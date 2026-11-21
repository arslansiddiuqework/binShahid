import type { Currency, PaymentStatus } from "@binshahid/shared/enums";

/** docs/06-PAYMENTS-LEDGER-SPEC.md. Card data never touches our system (PAY-08). */
export interface PaymentSessionInput {
  paymentLinkId: string;
  amountMinor: number;
  currency: Currency;
  customer: { name: string; email: string };
  description: string;
  successUrl: string;
  cancelUrl: string;
}

export interface VerifiedPaymentEvent {
  eventId: string;
  providerRef: string;
  transactionRef: string;
  status: PaymentStatus;
  amountMinor: number;
  currency: Currency;
  method?: string;
  raw: unknown;
}

export interface WebhookRequest {
  headers: Record<string, string | string[] | undefined>;
  rawBody: Buffer;
}

export interface PaymentProvider {
  id: string;
  supportedCurrencies: Currency[];
  createPaymentSession(input: PaymentSessionInput): Promise<{ providerRef: string; redirectUrl: string; expiresAt?: Date }>;
  /** Throws if the signature is invalid. */
  verifyWebhook(req: WebhookRequest): Promise<VerifiedPaymentEvent>;
  refund?(transactionRef: string, amountMinor: number): Promise<void>;
}
