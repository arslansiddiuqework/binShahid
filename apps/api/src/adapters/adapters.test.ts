import { describe, expect, it } from "vitest";
import { parseEnv } from "../config/env.ts";
import { createAdapters } from "./index.ts";
import { createMockPaymentProvider, MOCK_SIGNATURE_HEADER, signMockPayload } from "./payments/mock.ts";

describe("adapter factory (T0.07)", () => {
  it("builds mock/default providers from env", () => {
    const a = createAdapters(parseEnv({ EMAIL_PROVIDER: "mock", STORAGE_PROVIDER: "mock", AI_PROVIDER: "mock" }));
    expect([a.payments.id, a.email.id, a.whatsapp.id, a.crm.id, a.ai.id, a.storage.id]).toEqual(["mock", "mock", "mock", "none", "mock", "mock"]);
  });

  it("uses Claude for AI by default, unavailable without an API key", () => {
    const a = createAdapters(parseEnv({}));
    expect(a.ai.id).toBe("claude");
    expect(a.ai.available).toBe(false);
    expect(createAdapters(parseEnv({ ANTHROPIC_API_KEY: "sk-test" })).ai.available).toBe(true);
  });

  it("uses SMTP (Mailpit) and S3 by default", () => {
    const a = createAdapters(parseEnv({}));
    expect(a.email.id).toBe("smtp");
    expect(a.storage.id).toBe("s3");
  });

  it("fails fast for providers that aren't built yet", () => {
    expect(() => createAdapters(parseEnv({ WHATSAPP_PROVIDER: "cloud_api" }))).toThrow(/T4.06/);
    expect(() => createAdapters(parseEnv({ EMAIL_PROVIDER: "resend" }))).toThrow(/RESEND_API_KEY/);
  });
});

describe("mock payment provider (PAY-06 verification path)", () => {
  const provider = createMockPaymentProvider({ secret: "s3cret", baseUrl: "http://localhost:4000" });
  const body = Buffer.from(
    JSON.stringify({ eventId: "evt_1", providerRef: "mock_1", transactionRef: "txn_1", status: "paid", amountMinor: 125000, currency: "AED" }),
  );

  it("accepts a correctly signed webhook", async () => {
    const event = await provider.verifyWebhook({ headers: { [MOCK_SIGNATURE_HEADER]: signMockPayload("s3cret", body) }, rawBody: body });
    expect(event).toMatchObject({ transactionRef: "txn_1", status: "paid", amountMinor: 125000, currency: "AED" });
  });

  it("rejects a bad or missing signature", async () => {
    await expect(provider.verifyWebhook({ headers: { [MOCK_SIGNATURE_HEADER]: "0".repeat(64) }, rawBody: body })).rejects.toThrow(/signature/);
    await expect(provider.verifyWebhook({ headers: {}, rawBody: body })).rejects.toThrow(/signature/);
  });

  it("rejects payloads with unknown statuses, currencies or float amounts", async () => {
    for (const bad of [{ status: "settled" }, { currency: "USD" }, { amountMinor: 10.5 }]) {
      const raw = Buffer.from(JSON.stringify({ ...JSON.parse(body.toString()), ...bad }));
      await expect(provider.verifyWebhook({ headers: { [MOCK_SIGNATURE_HEADER]: signMockPayload("s3cret", raw) }, rawBody: raw })).rejects.toThrow(/payload/);
    }
  });

  it("creates a hosted payment session (no card fields on our side)", async () => {
    const session = await provider.createPaymentSession({
      paymentLinkId: "pl_1",
      amountMinor: 5000,
      currency: "SAR",
      customer: { name: "Test", email: "t@example.com" },
      description: "Invoice",
      successUrl: "http://x/ok",
      cancelUrl: "http://x/cancel",
    });
    expect(session.redirectUrl).toMatch(/^http:\/\/localhost:4000\/v1\/mock-gateway\/mock_/);
  });
});
