# Integrations (INT-01, T0.07)

Every third party sits behind an adapter in `apps/api/src/adapters/<kind>/` with a mock, chosen by env vars at startup (`createAdapters`). Unknown or not-yet-built providers **fail at startup** instead of silently falling back.

> Fees, limits and approval steps change. **Confirm current pricing and terms with each provider** before go-live — nothing here is a quote.

| Kind | Interface | Implementations now | Env vars | Blocked on | Notes |
|---|---|---|---|---|---|
| Payments | `PaymentProvider` (`payments/types.ts`) | `mock` (HMAC-SHA256 signed webhooks) | `PAYMENT_PROVIDER`, `PAYMENT_API_KEY`, `PAYMENT_WEBHOOK_SECRET` | Q-01 (bank account / legal name), Q-02 (gateway) | Hosted payment page only — no card fields in our UI (PAY-08). Only verified webhooks change payment/invoice/ledger state. Add the live gateway in T3.11 after sandbox testing. |
| Email | `EmailProvider` (`email/types.ts`) | `smtp` (nodemailer → Mailpit in dev), `resend` (HTTP API), `mock` | `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `RESEND_API_KEY`, `EMAIL_FROM` | Q-05 (recipients) | Production needs SPF, DKIM and DMARC on `binshahidtrading.com` (T5.02). |
| WhatsApp | `WhatsAppProvider` (`whatsapp/types.ts`) | `mock` | `WHATSAPP_PROVIDER`, `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_NUMBER` | Q-05 (number) | Phase 1 uses `wa.me` click-to-chat links only (no API). Phase 4 (T4.06) adds the WhatsApp Business Cloud API with pre-approved message templates. |
| CRM | `CrmProvider` (`crm/types.ts`) | `none` (default), `mock` | `CRM_PROVIDER`, `CRM_API_KEY` | Q-06 (which CRM, if any) | Until decided, leads live in the admin dashboard and email notifications. |
| AI | `AiProvider` (`ai/types.ts`) | `claude` (`claude.ts`), `mock` | `AI_PROVIDER`, `ANTHROPIC_API_KEY` | Admin → Settings → AI: on/off, model, monthly budget, messages per session | Built in T1.12. Answers only through tools that read published data (AI-06); without an API key the assistant reports itself unavailable and the widget offers WhatsApp + the lead form. Monthly spend counter in Redis `ai:budget:{yyyy-mm}` (AI-10). Server-side refusal fallback on models that support it. |
| Storage | `StorageProvider` (`storage/types.ts`) | `s3` (RustFS locally, Cloudflare R2 / AWS S3 in production), `mock` | `STORAGE_PROVIDER`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` | Q-11 (hosting accounts) | Buckets stay private; downloads use short-lived signed URLs. |

## Sandbox / local notes
- **Mailpit** (local): every email lands at http://localhost:8025 — nothing is delivered.
- **Mock payments**: `createPaymentSession` returns a local `/v1/mock-gateway/...` URL; tests sign webhook bodies with `signMockPayload(secret, body)`.
- **RustFS** (local S3): console at http://localhost:9001, dev credentials in `.env.example` only.

## Adding a provider
1. Implement the interface in `adapters/<kind>/<provider>.ts`.
2. Add its value to the env enum in `config/env.ts` and a branch in `createAdapters`.
3. Add the env vars to `.env.example`, `docker-compose.yml` and `docker-compose.prod.yml` together.
4. Write tests against the provider's sandbox, then record the decision in `DECISIONS.md`.
