import type { Env } from "../config/env.ts";
import type { AiProvider } from "./ai/types.ts";
import { createMockAiProvider } from "./ai/mock.ts";
import { createClaudeAiProvider } from "./ai/claude.ts";
import type { CrmProvider } from "./crm/types.ts";
import { createMockCrmProvider, noneCrmProvider } from "./crm/mock.ts";
import type { EmailProvider } from "./email/types.ts";
import { createMockEmailProvider } from "./email/mock.ts";
import { createResendEmailProvider } from "./email/resend.ts";
import { createSmtpEmailProvider } from "./email/smtp.ts";
import type { GoogleAuthProvider } from "./google/types.ts";
import { createGoogleAuthProvider } from "./google/google.ts";
import { createMockGoogleProvider } from "./google/mock.ts";
import type { PaymentProvider } from "./payments/types.ts";
import { createMockPaymentProvider } from "./payments/mock.ts";
import type { StorageProvider } from "./storage/types.ts";
import { createMockStorageProvider } from "./storage/mock.ts";
import { createS3StorageProvider } from "./storage/s3.ts";
import type { WhatsAppProvider } from "./whatsapp/types.ts";
import { createMockWhatsAppProvider } from "./whatsapp/mock.ts";

export interface Adapters {
  payments: PaymentProvider;
  email: EmailProvider;
  whatsapp: WhatsAppProvider;
  crm: CrmProvider;
  ai: AiProvider;
  storage: StorageProvider;
  /** Null until Google credentials are set. */
  google: GoogleAuthProvider | null;
}

/**
 * Picks each provider from env (T0.07, ADR-003). Unknown or not-yet-built providers fail fast
 * at startup rather than silently falling back.
 */
export function createAdapters(env: Env): Adapters {
  const payments = (() => {
    switch (env.PAYMENT_PROVIDER) {
      case "mock":
        return createMockPaymentProvider({ secret: env.PAYMENT_WEBHOOK_SECRET ?? "mock-webhook-secret", baseUrl: env.API_URL });
      default:
        throw new Error(`PAYMENT_PROVIDER "${env.PAYMENT_PROVIDER}" is not implemented yet (Q-02)`);
    }
  })();

  const email = (() => {
    switch (env.EMAIL_PROVIDER) {
      case "smtp":
        return createSmtpEmailProvider({ host: env.SMTP_HOST, port: env.SMTP_PORT, from: env.EMAIL_FROM });
      case "resend":
        if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is required when EMAIL_PROVIDER=resend");
        return createResendEmailProvider({ apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM });
      case "mock":
        return createMockEmailProvider();
    }
  })();

  const whatsapp = (() => {
    if (env.WHATSAPP_PROVIDER === "mock") return createMockWhatsAppProvider();
    throw new Error(`WHATSAPP_PROVIDER "${env.WHATSAPP_PROVIDER}" is built in T4.06`);
  })();

  const crm = env.CRM_PROVIDER === "none" ? noneCrmProvider : env.CRM_PROVIDER === "mock" ? createMockCrmProvider() : null;
  if (!crm) throw new Error(`CRM_PROVIDER "${env.CRM_PROVIDER}" is not implemented yet (Q-06)`);

  const storage =
    env.STORAGE_PROVIDER === "mock"
      ? createMockStorageProvider()
      : createS3StorageProvider({
          ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
          region: env.S3_REGION,
          bucket: env.S3_BUCKET,
          accessKeyId: env.S3_ACCESS_KEY_ID,
          secretAccessKey: env.S3_SECRET_ACCESS_KEY,
          forcePathStyle: env.S3_FORCE_PATH_STYLE,
        });

  // AI is optional: with no API key the chat widget offers WhatsApp and the lead form instead.
  const ai = env.AI_PROVIDER === "claude" ? createClaudeAiProvider({ apiKey: env.ANTHROPIC_API_KEY }) : createMockAiProvider();

  const google = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? createGoogleAuthProvider({ clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }) : null;

  return { payments, email, whatsapp, crm, ai, storage, google };
}

/** All-mock adapters for tests. */
export function createMockAdapters(): Adapters {
  return {
    payments: createMockPaymentProvider({ secret: "test-webhook-secret", baseUrl: "http://localhost:4000" }),
    email: createMockEmailProvider(),
    whatsapp: createMockWhatsAppProvider(),
    crm: createMockCrmProvider(),
    ai: createMockAiProvider(),
    storage: createMockStorageProvider(),
    google: createMockGoogleProvider(),
  };
}
