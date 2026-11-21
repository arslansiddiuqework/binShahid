import { QueueEvents, Worker } from "bullmq";
import { createClient } from "redis";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import type { RedisClient } from "../../src/config/redis.ts";
import { cacheKey, createCache } from "../../src/lib/cache.ts";
import { bullConnection, closeQueues, createQueues, type Queues } from "../../src/jobs/queues.ts";

let redis: RedisClient;
let queues: Queues;

beforeAll(async () => {
  redis = createClient({ url: inject("redisUrl") }) as RedisClient;
  await redis.connect();
  queues = createQueues(bullConnection(inject("redisUrl")));
});

afterAll(async () => {
  await closeQueues(queues);
  await redis.quit();
});

describe("cache (T0.13)", () => {
  it("loads once, serves from cache, and clears by prefix", async () => {
    const cache = createCache(redis);
    let loads = 0;
    const load = async () => ({ loads: ++loads });
    expect(await cache.getOrSet(cacheKey("catalogue", "AE", "list"), 60, load)).toEqual({ loads: 1 });
    expect(await cache.getOrSet(cacheKey("catalogue", "AE", "list"), 60, load)).toEqual({ loads: 1 });
    await cache.getOrSet(cacheKey("catalogue", "SA", "list"), 60, load);
    expect(await cache.invalidate(cacheKey("catalogue", "AE"))).toBe(1);
    expect(await cache.getOrSet(cacheKey("catalogue", "AE", "list"), 60, load)).toEqual({ loads: 3 });
    expect(await redis.ttl(cacheKey("catalogue", "SA", "list"))).toBeGreaterThan(0);
  });
});

describe("BullMQ queues and worker (T0.13, ADR-008)", () => {
  it("has the six queues from the architecture doc", () => {
    expect(Object.keys(queues).sort()).toEqual(["crm", "email", "notify", "pdf", "webhook", "whatsapp"]);
  });

  it("processes a job and retries a failing one", async () => {
    const connection = bullConnection(inject("redisUrl"));
    const events = new QueueEvents("notify", { connection });
    await events.waitUntilReady();
    let attempts = 0;
    const worker = new Worker(
      "notify",
      async (job) => {
        if (job.name === "flaky" && ++attempts < 2) throw new Error("temporary failure");
        return { ok: job.name };
      },
      { connection },
    );

    const ok = await queues.notify.add("hello", { message: "test" });
    expect(await ok.waitUntilFinished(events, 15_000)).toEqual({ ok: "hello" });

    const flaky = await queues.notify.add("flaky", {}, { attempts: 3, backoff: { type: "fixed", delay: 100 } });
    expect(await flaky.waitUntilFinished(events, 15_000)).toEqual({ ok: "flaky" });
    expect(attempts).toBe(2);

    await worker.close();
    await events.close();
  });
});
