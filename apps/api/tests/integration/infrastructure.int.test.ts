import mongoose, { Schema } from "mongoose";
import { createClient } from "redis";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { connectTestDb, disconnectTestDb } from "../helpers/db.ts";

/**
 * Proves the infrastructure the money rules depend on (docs/03-DATA-MODEL.md "Transactions"):
 * multi-document transactions on a replica set, atomic counters, and Redis.
 */
const Counter = mongoose.model(
  "TestCounter",
  new Schema({ key: { type: String, required: true, unique: true }, value: { type: Number, default: 0 } }, { collection: "test-counters" }),
);
const Entry = mongoose.model("TestEntry", new Schema({ ref: String, amountMinor: Number }, { collection: "test-entries" }));

describe("MongoDB replica set", () => {
  beforeAll(async () => {
    await connectTestDb("infra_test");
    await Promise.all([Counter.init(), Entry.init()]);
  });
  afterAll(disconnectTestDb);

  it("commits a multi-document transaction", async () => {
    const session = await mongoose.startSession();
    await session.withTransaction(async () => {
      await Counter.findOneAndUpdate({ key: "INV-AE-2026" }, { $inc: { value: 1 } }, { upsert: true, session });
      await Entry.create([{ ref: "INV-AE-2026-0001", amountMinor: 125000 }], { session });
    });
    await session.endSession();
    expect((await Counter.findOne({ key: "INV-AE-2026" }))?.value).toBe(1);
    expect(await Entry.countDocuments({ ref: "INV-AE-2026-0001" })).toBe(1);
  });

  it("rolls back every write when the transaction fails", async () => {
    const session = await mongoose.startSession();
    await expect(
      session.withTransaction(async () => {
        await Counter.findOneAndUpdate({ key: "INV-SA-2026" }, { $inc: { value: 1 } }, { upsert: true, session });
        await Entry.create([{ ref: "INV-SA-2026-0001", amountMinor: 5000 }], { session });
        throw new Error("ledger write failed");
      }),
    ).rejects.toThrow("ledger write failed");
    await session.endSession();
    expect(await Counter.findOne({ key: "INV-SA-2026" })).toBeNull();
    expect(await Entry.countDocuments({ ref: "INV-SA-2026-0001" })).toBe(0);
  });

  it("hands out unique sequential numbers under concurrency (atomic $inc)", async () => {
    const results = await Promise.all(
      Array.from({ length: 25 }, () =>
        Counter.findOneAndUpdate({ key: "RFQ-AE-2026" }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after" }),
      ),
    );
    const values = results.map((r) => r?.value).sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(new Set(values).size).toBe(25);
    expect(values.at(-1)).toBe(25);
  });
});

describe("Redis", () => {
  it("stores and expires keys", async () => {
    const client = createClient({ url: inject("redisUrl") });
    await client.connect();
    await client.set("test:key", "value", { expiration: { type: "EX", value: 60 } });
    expect(await client.get("test:key")).toBe("value");
    expect(await client.ttl("test:key")).toBeGreaterThan(0);
    await client.quit();
  });
});
