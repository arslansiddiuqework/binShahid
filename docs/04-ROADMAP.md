# 04 — Roadmap & Task Plan

How to use: Claude Code works **one task at a time, top to bottom**. Each task lists the requirement IDs it satisfies and a "Done when" check. Tick `[x]` only after the check passes, then update `PROGRESS.md` and `10-TRACEABILITY.md`.
Phases 1–4 match PDF §14. Phase 0 (setup) and Phase 5 (launch) are added for professional delivery.

Legend: 🛑 = needs a client answer (see `09-OPEN-QUESTIONS.md`) before it can be fully finished.

---

## Phase 0 — Foundation & setup
- [x] **T0.01** Monorepo: pnpm workspaces with `apps/api` (Express 5 + TS), `apps/web` (React Router framework mode, SSR), `apps/admin` (React + Vite), `packages/shared`; ESLint, Prettier, strict TS, git. *Done when:* each app builds and `GET /v1/health` returns ok.
- [x] **T0.02** Tailwind + shadcn/ui + design tokens in `web` and `admin` (placeholder brand, Q-12). *Done when:* a sample page renders with the tokens in both apps.
- [x] **T0.03** Testing & CI: Vitest + Supertest (API against Docker Mongo/Redis or testcontainers), Playwright, root script `pnpm check` (typecheck, lint, unit). *Done when:* `pnpm check` passes.
- [x] **T0.04** CMS & settings foundation: `settings` model (site, country, feature flags, navigation, notifications, AI) with Redis cache; `media` upload (multer → S3 adapter, RustFS in dev, type/size limits); admin settings screens. *(TECH-03)*
- [ ] **T0.05** Auth & RBAC: `admins` model, argon2, express-session + connect-redis, CSRF, login rate limit, TOTP 2FA, `requireRole` middleware, admin login screen; tests for every role. *(SEC-01, SEC-02)*
- [ ] **T0.06** i18n: i18next in `web` and `admin` (`en` only), RTL-safe layout utilities, `i18n/en.json`. *(PAGE-05)*
- [x] **T0.07** Adapter interfaces + mocks: `PaymentProvider`, `EmailProvider`, `WhatsAppProvider`, `CrmProvider`, `AiProvider`, `StorageProvider`; write `docs/INTEGRATIONS.md` (keys, fees, sandbox notes). *(INT-01, PAY-09)*
- [x] **T0.08** Content lint test: fails if "GCC" or "guarantee(d)" appear in UI strings or seed data (allow-list for disclaimers that say "do not guarantee"). *(CTRY-01, PL-03)*
- [x] **T0.09** Seed script with **clearly-marked placeholder** data (prefix `[PLACEHOLDER]`) + first super-admin creation script. *(OUT-04)*
- [ ] **T0.10** `.env.example` (zod-validated config at startup), README, staging deploy skeleton.
- [ ] **T0.11** Docker dev environment: `docker-compose.yml` with mongo (single-node replica set `rs0` + init), redis, api, worker, web, admin, storage (RustFS), mailpit; healthchecks; `pnpm docker:up`. *Done when:* `docker compose up` brings everything up and a transaction test passes against Mongo.
- [x] **T0.12** API foundation: config, pino logging, helmet, CORS (web/admin origins only), Mongoose `sanitizeFilter` + `rejectOperatorKeys` middleware, `validate(zod)` middleware, error format, pagination helper, OpenAPI generation.
- [x] **T0.13** Redis foundation: rate-limit middleware, cache helper with clearing on update, BullMQ queues + `worker.ts` entrypoint with a sample job.
- [ ] **T0.14** Admin app shell: layout, sidebar by role, login/logout/2FA, TanStack Query API client with CSRF, generic data table + form components (reused by every admin screen).
- [ ] **T0.15** Production Docker: multi-stage Dockerfiles (non-root), `docker-compose.prod.yml`, Caddyfile (HTTPS for web/admin/api subdomains). *Done when:* the prod compose stack runs locally.

> **Rule for every feature task from Phase 1 on:** "build X" means **Mongoose model + shared zod schema + API routes + admin screen (if admins manage it) + frontend UI + tests**, unless the task says otherwise.

## Phase 1 — Website launch (PDF §14 Phase 1)
- [ ] **T1.01** `pages` (block-based content) and `services` models + public API + admin editors (TipTap rich text, process steps, packages, disclaimers). *(TECH-03, PAGE-03)*
- [ ] **T1.02** Site shell: header (logo, nav, WhatsApp, quote CTA), footer (contact, legal), cookie banner.
- [ ] **T1.03** Main navigation **exactly** per PAGE-06 + mobile menu; responsive layout. *(PAGE-04, PAGE-06)*
- [ ] **T1.04** `faqs` model (draft/published) + admin FAQ editor + FAQ block on service pages. *(AI-02 basic, VA-03)*
- [ ] **T1.05** Home + About Us (profile, founder, capabilities). *(PAGE-08, PAGE-01)*
- [ ] **T1.06** Contact / Request a Quote page + general enquiry form. *(PAGE-02)*
- [ ] **T1.07** Shared form system: zod schemas, contact block, consent, Turnstile, uploads, `service-requests` model + admin list/detail, confirmation page/email with reference. *(FORM-01)*
- [ ] **T1.08** Amazon FBA & Noon FBN pages (content + marketplace disclaimer; full product-linked form arrives T2.08 — P1 uses general service form). *(MKT-04)*
- [ ] **T1.09** China Sourcing & Logistics page + full form (CHN-02); claims controlled by flags (CHN-04). *(CHN-01, CHN-02, CHN-04)* 🛑 Q-15
- [ ] **T1.10** 3PL, Virtual Assistant, Amazon PL, Noon PL pages with process steps, packages, disclaimers, forms. *(TPL-01 info, TPL-06, VA-01..04, PL-01..04)*
- [ ] **T1.11** WhatsApp click-to-chat everywhere (header, footer, chat widget). *(AI-09)* 🛑 Q-05
- [ ] **T1.12** AI chatbot v1: widget + `POST /v1/public/chat` + tools `search_faqs`, `create_lead`, `handoff_to_human`; FAQ-only answers; transcripts in `chat-sessions`; rate limits & budget. *(AI-01, AI-06, AI-07, AI-08, AI-09, AI-10)*
- [ ] **T1.13** AI eval suite v1 (`tests/ai-evals`) — must-refuse & must-handoff cases pass 100%. *(AI-06)*
- [ ] **T1.14** Email notifications: new enquiry, new lead → recipients from `notification-settings`. *(ADM-03, ADM-04)* 🛑 Q-05
- [ ] **T1.15** SEO: metadata per page, sitemap, robots, schema.org, OG images, clean slugs. *(TECH-01)*
- [ ] **T1.16** Analytics + consent-aware loading + form/lead events. *(TECH-02)*
- [ ] **T1.17** Compliance content pass with `compliance-reviewer` agent (no GCC, no guarantees, no unoffered services, indicative-price wording). *(CTRY-01, CHN-04, PL-03, MKT-04)*
- [ ] **T1.18** Responsive & accessibility QA (375/768/1280; Lighthouse ≥ 90). *(PAGE-04)*
- [ ] **T1.19** Security baseline: HTTPS/HSTS, security headers, admin 2FA option, login rate limit, legal pages (draft). *(SEC-01..05, PAGE-07)*
- [ ] **T1.20** Audit log service/middleware for sensitive changes + admin audit viewer. *(ADM-05)*
- [ ] **T1.21** Phase 1 review (`/phase-review 1`) + staging deploy for client review.

## Phase 2 — Wholesale & quotations (PDF §14 Phase 2)
- [ ] **T2.01** Country selector (UAE/KSA) in header + gate modal; cookie; currency map AED/SAR; formatting. *(CTRY-02, CTRY-03)*
- [ ] **T2.02** `product-categories` + `products` with `countryOffers` (availability, stockStatus, MOQ, showPrice, priceTiers), FBA/FBN eligibility. *(CAT-08, CAT-05, CTRY-04)*
- [ ] **T2.03** Catalogue listing: country-gated, filtered, categories, search. *(CAT-01, CAT-10)*
- [ ] **T2.04** Product page: images, specs, SKU, availability, MOQ, tier table, price when enabled, indicative disclaimer. *(CAT-02, CAT-09)* 🛑 Q-13/Q-14
- [ ] **T2.05** RFQ basket: multi-product quantities, MOQ validation, tier price preview, persistence. *(CAT-03, CAT-04, CAT-05)*
- [ ] **T2.06** RFQ submit: supply model (exactly 3), contact details, reference no., confirmation + email. *(CAT-06, CAT-07, OUT-02)*
- [ ] **T2.07** RFQ admin workflow: list/detail views, 5 statuses with history, assignment, internal notes, notifications. *(ADM-02, CAT-07)*
- [ ] **T2.08** FBA/FBN request form linked to eligible products. *(MKT-01, MKT-02)*
- [ ] **T2.09** `quotations` with typed line items (incl. 7 China line types), VAT config, totals. *(CHN-03, MKT-03, G-01)*
- [ ] **T2.10** Quotation PDF, send by email, secure customer accept link → RFQ status Accepted. *(MKT-03, G-06)*
- [ ] **T2.11** Admin dashboard home widgets: new RFQs, open quotations, new leads.
- [ ] **T2.12** Product CSV import/export. *(CAT-08)*
- [ ] **T2.13** Phase 2 review + E2E: browse → basket → RFQ → quotation → accept.

## Phase 3 — Customer accounts & operations (PDF §14 Phase 3)
- [ ] **T3.01** `customers` model + admin screens (profile fields), link RFQs/requests/quotations to customers. *(CUST-01)*
- [ ] **T3.02** Customer detail admin view: quotations, requests, transactions, ledger, admin-only notes. *(CUST-02)*
- [ ] **T3.03** `invoices` + sequential numbering per country (`counters`, transactional) + PDF. *(INV-01)* 🛑 Q-07/Q-08
- [ ] **T3.04** `ledger-entries` append-only + posting hooks + per-currency balances + unit tests. *(LED-01, LED-06)*
- [ ] **T3.05** Statements: date range, PDF + CSV, expiring share link, not-a-bank disclaimer. *(LED-02, LED-05)*
- [ ] **T3.06** Payments: `payment-links` (full/partial), `MockProvider`, hosted redirect, statuses. *(PAY-01..05, PAY-08, PAY-09)* 🛑 Q-01/Q-02 for live
- [ ] **T3.07** Webhook handler: signature verify, idempotency, update invoice, post ledger credit, receipt PDF + email, notify admins. *(PAY-06, LED-03, ADM-03)*
- [ ] **T3.08** Customer portal behind `customerPortal` flag: login, own quotations/invoices/payments/ledger/statements, pay button; **access tests** for cross-customer leakage. *(SEC-01, LED-04)* 🛑 Q-04
- [ ] **T3.09** 3PL operations: warehouses, inbound receipts, stock movements, storage records, pick/pack/dispatch, stock-on-hand view. *(TPL-04)* 🛑 Q-10
- [ ] **T3.10** Payments admin table (ref, amount, currency, date, customer, invoice, status) + CSV; refunds → ledger. *(PAY-07, PAY-05, G-12)*
- [ ] **T3.11** Live gateway adapter (after Q-02) in sandbox, then production keys.
- [ ] **T3.12** Phase 3 review + security audit (`security-auditor` agent) + E2E: invoice → link → pay (mock) → ledger → statement.

## Phase 4 — AI pricing & automation (PDF §14 Phase 4)
- [ ] **T4.01** `rate-cards` + `rate-items` (units, minimums, tiers, conditions, country, effective dates); seed AI-04 examples **unpublished**. *(TPL-01..03, AI-03..05, CTRY-04)* 🛑 Q-03
- [ ] **T4.02** Public rate-card display on 3PL/VA/China/PL pages (published + effective only) + "custom quote" CTA. *(TPL-05)*
- [ ] **T4.03** FAQ management workflow: review dates, reviewer, bulk publish/unpublish, AI-usage stats. *(AI-02)*
- [ ] **T4.04** AI tools `get_rate`, `get_product_availability` (country-aware, published only), behind `aiPricingAnswers` flag. *(AI-01, AI-06)*
- [ ] **T4.05** AI eval suite v2: pricing accuracy, unconfigured price → handoff, no invented customs/timelines. *(AI-06, AI-07)*
- [ ] **T4.06** WhatsApp Business notifications (template messages) + per-event routing. *(ADM-04)* 🛑 Q-05
- [ ] **T4.07** CRM adapter (if chosen) for leads/RFQs. *(AI-08, INT-01)* 🛑 Q-06
- [ ] **T4.08** Reports: RFQs, customers, service enquiries, sales quotations, ledger balances, 3PL activity, payments — filters + CSV. *(RPT-01)*
- [ ] **T4.09** Admin dashboard polish: KPIs, quick actions.
- [ ] **T4.10** Performance & cost review (caching, AI token use).
- [ ] **T4.11** *(Optional, quoted separately)* Arabic: enable `ar` locale, RTL QA, translatable content fields (`{ en, ar }`) in models + admin editors, AI Arabic replies. *(PAGE-05, OUT-06)*
- [ ] **T4.12** Phase 4 review.

## Phase 5 — Launch & handover
- [ ] **T5.01** Replace all `[PLACEHOLDER]` data with client data; script fails if any placeholder remains published.
- [ ] **T5.02** Production deploy (`docker-compose.prod.yml` on VPS, MongoDB Atlas / managed Redis if chosen), domain `binshahidtrading.com`, DNS, email SPF/DKIM/DMARC.
- [ ] **T5.03** Backups verified: Mongo (Atlas backups or `mongodump` cron to off-site) + Redis AOF + media bucket — restore drill done, monitoring (Sentry, uptime). *(SEC-04)*
- [ ] **T5.04** Final traceability check: every row in `10-TRACEABILITY.md` ☑.
- [ ] **T5.05** Admin user guide (`docs/ADMIN-GUIDE.md`) + handover.
