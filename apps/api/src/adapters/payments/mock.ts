import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { CURRENCIES, PAYMENT_STATUSES, type Currency, type PaymentStatus } from "@binshahid/shared/enums";
import type { PaymentProvider, VerifiedPaymentEvent, WebhookRequest } from "./types.ts";

export const MOCK_SIGNATURE_HEADER = "x-mock-signature";

export function signMockPayload(secret: string, rawBody: Buffer | string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

/**
 * Mock gateway used until Q-01/Q-02 are answered (PAY-09). Webhooks are HMAC-SHA256 signed with
 * PAYMENT_WEBHOOK_SECRET, so the real verification path (signature → idempotency → amount check)
 * is exercised in tests.
 */
export function createMockPaymentProvider({ secret, baseUrl }: { secret: string; baseUrl: string }): PaymentProvider {
  return {
    id: "mock",
    supportedCurrencies: [...CURRENCIES],
    async createPaymentSession(input) {
      const providerRef = `mock_${randomUUID()}`;
      const url = new URL(`${baseUrl}/v1/mock-gateway/${providerRef}`);
      url.searchParams.set("amount", String(input.amountMinor));
      url.searchParams.set("currency", input.currency);
      return { providerRef, redirectUrl: url.toString(), expiresAt: new Date(Date.now() + 24 * 3600_000) };
    },
    async verifyWebhook({ headers, rawBody }: WebhookRequest): Promise<VerifiedPaymentEvent> {
      const given = headers[MOCK_SIGNATURE_HEADER];
      const expected = signMockPayload(secret, rawBody);
      if (typeof given !== "string" || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
        throw new Error("Invalid webhook signature");
      }
      const body = JSON.parse(rawBody.toString("utf8")) as Record<string, unknown>;
      const status = body.status as PaymentStatus;
      const currency = body.currency as Currency;
      if (!PAYMENT_STATUSES.includes(status) || !CURRENCIES.includes(currency) || !Number.isSafeInteger(body.amountMinor)) {
        throw new Error("Invalid webhook payload");
      }
      return {
        eventId: String(body.eventId),
        providerRef: String(body.providerRef),
        transactionRef: String(body.transactionRef),
        status,
        amountMinor: body.amountMinor as number,
        currency,
        method: "mock_card",
        raw: body,
      };
    },
    async refund() {
      /* mock: nothing to call */
    },
  };
}
