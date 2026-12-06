# 04 — Roadmap & Task Plan

How to use: Claude Code works **one task at a time, top to bottom**. Each task lists the requirement IDs it satisfies and a "Done when" check. Tick `[x]` only after the check passes, then update `PROGRESS.md` and `10-TRACEABILITY.md`.
Phases 1–4 match PDF §14 (re-phased 27 Nov 2026 for the updated scope — see `reviews/SCOPE-CHANGE-2026-11-27.md`). Phase 0 (setup) and Phase 5 (launch) are added for professional delivery.

Legend: 🛑 = needs a client answer (see `09-OPEN-QUESTIONS.md`) before it can be fully finished.

---

## Phase 0 — Foundation & setup
- [x] **T0.01** Monorepo: pnpm workspaces with `apps/api` (Express 5 + TS), `apps/web` (React Router framework mode, SSR), `apps/admin` (React + Vite), `packages/shared`; ESLint, Prettier, strict TS, git. *Done when:* each app builds and `GET /v1/health` returns ok.
- [x] **T0.02** Tailwind + shadcn/ui + design tokens in `web` and `admin` (placeholder brand, Q-12). *Done when:* a sample page renders with the tokens in both apps.
- [x] **T0.03** Testing & CI: Vitest + Supertest (API against Docker Mongo/Redis or testcontainers), Playwright, root script `pnpm check` (typecheck, lint, unit). *Done when:* `pnpm check` passes.
- [x] **T0.04** CMS & settings foundation: `settings` model (site, country, feature flags, navigation, notifications, AI) with Redis cache; `media` upload (multer → S3 adapter, RustFS in dev, type/size limits); admin settings screens. *(TECH-03)*
- [x] **T0.05** Auth & RBAC: `admins` model, argon2, express-session + connect-redis, CSRF, login rate limit, TOTP 2FA, `requireRole` middleware, admin login screen; tests for every role. *(SEC-01, SEC-02)*
- [x] **T0.06** i18n: i18next in `web` and `admin` (`en` only), RTL-safe layout utilities, `i18n/en.json`. *(PAGE-05)*
- [x] **T0.07** Adapter interfaces + mocks: `PaymentProvider`, `EmailProvider`, `WhatsAppProvider`, `CrmProvider`, `AiProvider`, `StorageProvider`; write `docs/INTEGRATIONS.md` (keys, fees, sandbox notes). *(INT-01, PAY-09)*
- [x] **T0.08** Content lint test: fails if "GCC" or "guarantee(d)" appear in UI strings or seed data (allow-list for disclaimers that say "do not guarantee"). *(CTRY-01, PL-03)*
- [x] **T0.09** Seed script with **clearly-marked placeholder** data (prefix `[PLACEHOLDER]`) + first super-admin creation script. *(OUT-04)*
- [x] **T0.10** `.env.example` (zod-validated config at startup), README, staging deploy skeleton.
- [x] **T0.11** Docker dev environment: `docker-compose.yml` with mongo (single-node replica set `rs0` + init), redis, api, worker, web, admin, storage (RustFS), mailpit; healthchecks; `pnpm docker:up`. *Done when:* `docker compose up` brings everything up and a transaction test passes against Mongo.
- [x] **T0.12** API foundation: config, pino logging, helmet, CORS (web/admin origins only), Mongoose `sanitizeFilter` + `rejectOperatorKeys` middleware, `validate(zod)` middleware, error format, pagination helper, OpenAPI generation.
- [x] **T0.13** Redis foundation: rate-limit middleware, cache helper with clearing on update, BullMQ queues + `worker.ts` entrypoint with a sample job.
- [x] **T0.14** Admin app shell: layout, sidebar by role, login/logout/2FA, TanStack Query API client with CSRF, generic data table + form components (reused by every admin screen).
- [x] **T0.15** Production Docker: multi-stage Dockerfiles (non-root), `docker-compose.prod.yml`, Caddyfile (HTTPS for web/admin/api subdomains). *Done when:* the prod compose stack runs locally.

> **Rule for every feature task from Phase 1 on:** "build X" means **Mongoose model + shared zod schema + API routes + admin screen (if admins manage it) + frontend UI + tests**, unless the task says otherwise.

## Phase 1 — Website launch (PDF §14 Phase 1)
- [x] **T1.01** `pages` (block-based content) and `services` models + public API + admin editors (TipTap rich text, process steps, packages, disclaimers). *(TECH-03, PAGE-03)*
- [x] **T1.02** Site shell: header (logo, nav, WhatsApp, quote CTA), footer (contact, legal), cookie banner.
- [x] **T1.03** Main navigation **exactly** per PAGE-06 + mobile menu; responsive layout. *(PAGE-04, PAGE-06)*
- [x] **T1.04** `faqs` model (draft/published) + admin FAQ editor + FAQ block on service pages. *(AI-02 basic, VA-03)*
- [x] **T1.05** Home + About Us (profile, founder, capabilities). *(PAGE-08, PAGE-01)*
- [x] **T1.06** Contact / Request a Quote page + general enquiry form. *(PAGE-02)*
- [x] **T1.07** Shared form system: zod schemas, contact block, consent, Turnstile, uploads, `service-requests` model + admin list/detail, confirmation page/email with reference. *(FORM-01)*
- [x] **T1.08** Amazon FBA & Noon FBN pages (content + marketplace disclaimer; full product-linked form arrives T2.08 — P1 uses general service form). *(MKT-04)*
- [x] **T1.09** China Sourcing & Logistics page + full form (CHN-02); claims controlled by flags (CHN-04). *(CHN-01, CHN-02, CHN-04)* 🛑 Q-15
- [x] **T1.10** 3PL, Virtual Assistant, Amazon PL, Noon PL pages with process steps, packages, disclaimers, forms. *(TPL-01 info, TPL-06, VA-01..04, PL-01..04)*
- [x] **T1.11** WhatsApp click-to-chat everywhere (header, footer, chat widget). *(AI-09)* 🛑 Q-05
- [x] **T1.12** AI chatbot v1: widget + `POST /v1/public/chat` + tools `search_faqs`, `create_lead`, `handoff_to_human`; FAQ-only answers; transcripts in `chat-sessions`; rate limits & budget. *(AI-01, AI-06, AI-07, AI-08, AI-09, AI-10)*
- [ ] **T1.13** AI eval suite v1 (`tests/ai-evals`) — must-refuse & must-handoff cases pass 100%. *(AI-06)*
- [x] **T1.14** Email notifications: new enquiry, new lead → recipients from `notification-settings`. *(ADM-03, ADM-04)* 🛑 Q-05
- [x] **T1.15** SEO: metadata per page, sitemap, robots, schema.org, OG images, clean slugs. *(TECH-01)*
- [x] **T1.16** Analytics + consent-aware loading + form/lead events. *(TECH-02)*
- [x] **T1.17** Compliance content pass with `compliance-reviewer` agent (no GCC, no guarantees, no unoffered services, indicative-price wording). *(CTRY-01, CHN-04, PL-03, MKT-04)*
- [x] **T1.18** Responsive & accessibility QA (375/768/1280; Lighthouse ≥ 90). *(PAGE-04)*
- [x] **T1.19** Security baseline: HTTPS/HSTS, security headers, admin 2FA option, login rate limit, legal pages (draft). *(SEC-01..05, PAGE-07)*
- [x] **T1.20** Audit log service/middleware for sensitive changes + admin audit viewer. *(ADM-05)*
- [x] **T1.22** Rebrand to **BinShahid Nexus** / `binshahidnexus.com` across code, seed, env example and docs.
- [x] **T1.23** Prices only for logged-in customers: public catalogue/product/basket APIs never return prices; product page and basket show Get a Quote, WhatsApp and AI chat; AI never discloses product prices to visitors; eval case. *(CAT-02, AI-11)*
- [x] **T1.24** 3PL page "Coming Soon": notice, planned services, Contact/WhatsApp CTAs; no 3PL form or rates. *(PAGE-09)* 🛑 Q-20
- [x] **T1.25** Virtual Assistant packages exactly Basic / Standard / Premium (inclusions, monthly price, conditions) + custom quote CTA; admin editor. *(VA-02, VA-03)* 🛑 Q-03
- [x] **T1.26** Social media links (Facebook, Instagram, LinkedIn) in site settings → header/footer and Contact page. *(SOC-01)* 🛑 Q-17
- [x] **T1.27** Client Success Stories: `success-stories` model (video embed, screenshots, consent, hide client name, published), admin screen, Home section + `/success-stories` page, disclaimer. *(STORY-01..05)* 🛑 Q-17/Q-18
- [x] **T1.29** Competitor-review content, service pages (`reviews/COMPETITOR-REVIEW-2026-11-28.md` A1, A4, A5, A8): FAQPage structured data; "What's included / not included" per service (CMS, default wording); China shipping-mode guide with admin-entered indicative transit times; product compliance guide (SABER / SFDA / ECAS) with fixed disclaimer. *(TECH-01, PAGE-03, CHN-01, CHN-04)*
- [x] **T1.30** Competitor-review content, Home / About / catalogue (A2, A3, A6, A7): quick quote → pre-filled Contact enquiry; supply-model comparison on the catalogue; key figures from site settings (empty = neutral built-in facts, never invented); category grid once a market is chosen. *(PAGE-01, PAGE-02, CAT-01, CAT-06)*
- [x] **T1.31** Client brand system (ADR-014): supplied logo files and favicons, brand colours, Inter only, type scale, buttons/inputs/cards per the guide, share images regenerated; admin uses the same tokens and logos. *(PAGE-04, Q-12)*
- [x] **T1.32** Header and home per the brand guide: one-line desktop header with a "Services" menu (PAGE-06 labels unchanged), "Serving UAE and Saudi Arabia" hero with Get a Quote / Chat on WhatsApp, three service cards, navy footer with reversed logo. *(PAGE-06, PAGE-08, SOC-01)*
- [x] **T1.33** Product page visitor view per the client sample: market stock tag, SKU tag, Front/Side/Pack/Carton gallery, price box with MOQ and Get a Quote / WhatsApp / Ask AI Assistant, specifications card. Logged-in view (tier cards, supply model pre-select) comes with T2.14. *(CAT-02, CAT-09)*
- [ ] **T1.28** Phase 1 audit follow-ups (low, before production — see `reviews/PHASE-1-REVIEW.md`): chat-transcript retention TTL from a setting (🛑 Q-09); self-hosted MongoDB auth (keyFile + least-privilege user) — not needed now, Atlas chosen (Q-11); ✅ caddy `depends_on` api/web `service_healthy` (6 Dec); ✅ 404 `/v1/admin/*` and hide OpenAPI on the public API domain (6 Dec); `validate()` in content/settings routes; Turnstile checked before uploads are buffered. *(SEC-01..05)*
- [x] **T1.21** Phase 1 review (`/phase-review 1`) — `reviews/PHASE-1-REVIEW.md`, 28 Nov 2026. Staging deploy waits for a server (T5.02).

## Phase 2 — Wholesale, quotations & 3PL (PDF §14 Phase 2)
- [x] **T2.01** Country selector (UAE/KSA) in header + gate modal; cookie; currency map AED/SAR; formatting. *(CTRY-02, CTRY-03)*
- [ ] **T2.02** `product-categories` + `products` with `countryOffers` (availability, stockStatus, MOQ, showPrice, priceTiers), FBA/FBN eligibility. *(CAT-08, CAT-05, CTRY-04)*
- [x] **T2.03** Catalogue listing: country-gated, filtered, categories, search. *(CAT-01, CAT-10)*
- [x] **T2.04** Product page: images, specs, SKU, availability, MOQ, tier table, price for logged-in customers only (T1.23, T2.14), indicative disclaimer. *(CAT-02, CAT-09)* 🛑 Q-13
- [ ] **T2.05** RFQ basket: multi-product quantities, MOQ validation, tier price preview, persistence. *(CAT-03, CAT-04, CAT-05)*
- [x] **T2.06** RFQ submit: supply model (exactly 3), contact details, reference no., confirmation + email. *(CAT-06, CAT-07, OUT-02)*
- [ ] **T2.07** RFQ admin workflow: list/detail views, 5 statuses with history, assignment, internal notes, notifications. *(ADM-02, CAT-07)*
- [x] **T2.08** FBA/FBN request form linked to eligible products. *(MKT-01, MKT-02)*
- [ ] **T2.09** `quotations` with typed line items (incl. 7 China line types), VAT config, totals. *(CHN-03, MKT-03, G-01)*
- [ ] **T2.10** Quotation PDF, send by email, secure customer accept link → RFQ status Accepted. *(MKT-03, G-06)*
- [ ] **T2.11** Admin dashboard home widgets: new RFQs, open quotations, new leads.
- [ ] **T2.12** Product CSV import/export. *(CAT-08)*
- [ ] **T2.14** Customer registration + login (email verification, password reset, sessions), prices shown only to logged-in customers; link RFQs to the customer. *(CUST-03, CAT-02, SEC-01)*
- [ ] **T2.15** Customer categories `direct` / `referred`, per-customer discount % or special price; shown only to that customer as indicative. *(PRC-01..03)* 🛑 Q-16/Q-19
- [ ] **T2.16** `special-offers`: offer price/discount, date window or weekdays, auto-expiry at read time; admin screen; offer badge for logged-in customers. *(OFR-01, OFR-02)*
- [ ] **T2.17** `referral-partners`: admin create, partner self-registration with consent, ID fields encrypted, card images private, unique ID hash, statuses (pending_verification / active / reverification_required / suspended), manual verification record, payout-name check, partner login. *(REF-01..06)* 🛑 Q-21
- [ ] **T2.18** Partner registers clients → activation email → set password → linked; referral link `/r/<code>` + code at sign-up; one partner per client; self-referral blocked; admin-only re-link (audited). *(REF-07..10)*
- [ ] **T2.19** Partner portal: clients with Pending/Confirmed status and their RFQs/orders. *(REF-11)*
- [ ] **T2.20** Partner terms (discount, commission % or fixed, period, conditions) + admin notifications for partner registrations and client confirmations. *(REF-12)* 🛑 Q-16
- [ ] **T2.21** 3PL services + rate card: `rate-cards`/`rate-items` (units, minimums, tiers, country, effective dates), public 3PL page with published rates replacing Coming Soon, 3PL enquiry form. *(TPL-01..03, TPL-05, TPL-06, AI-03, AI-04)* 🛑 Q-03
- [ ] **T2.22** 3PL operational records: warehouses, inbound receipts, stock movements, storage records, pick/pack/dispatch, stock on hand. *(TPL-04)* 🛑 Q-10
- [ ] **T2.13** Phase 2 review + E2E: browse → register/login → prices → basket → RFQ → quotation → accept; partner → client activation.

## Phase 3 — Customer accounts & operations (PDF §14 Phase 3)
- [ ] **T3.01** `customers` model + admin screens (profile fields), link RFQs/requests/quotations to customers. *(CUST-01)*
- [ ] **T3.02** Customer detail admin view: quotations, requests, transactions, ledger, admin-only notes. *(CUST-02)*
- [ ] **T3.03** `invoices` + sequential numbering per country (`counters`, transactional) + PDF. *(INV-01)* 🛑 Q-07/Q-08
- [ ] **T3.04** `ledger-entries` append-only + posting hooks + per-currency balances + unit tests. *(LED-01, LED-06)*
- [ ] **T3.05** Statements: date range, PDF + CSV, expiring share link, not-a-bank disclaimer. *(LED-02, LED-05)*
- [ ] **T3.06** Payments: `payment-links` (full/partial), `MockProvider`, hosted redirect, statuses. *(PAY-01..05, PAY-08, PAY-09)* 🛑 Q-01/Q-02 for live
- [ ] **T3.07** Webhook handler: signature verify, idempotency, update invoice, post ledger credit, receipt PDF + email, notify admins. *(PAY-06, LED-03, ADM-03)*
- [ ] **T3.08** Customer portal behind `customerPortal` flag (login itself ships in T2.14): own quotations/invoices/payments/ledger/statements, pay button; **access tests** for cross-customer leakage. *(SEC-01, LED-04)* 🛑 Q-04
- [ ] ~~**T3.09**~~ *Moved to T2.22 (updated scope).* 3PL operations: warehouses, inbound receipts, stock movements, storage records, pick/pack/dispatch, stock-on-hand view. *(TPL-04)* 🛑 Q-10
- [ ] **T3.10** Payments admin table (ref, amount, currency, date, customer, invoice, status) + CSV; refunds → ledger. *(PAY-07, PAY-05, G-12)*
- [ ] **T3.11** Live gateway adapter (after Q-02) in sandbox, then production keys.
- [ ] **T3.13** Reward points: append-only points ledger, admin awards/adjusts, customer sees balance, admin redeems against an approved quotation/invoice. *(PTS-01..03)* 🛑 Q-16
- [ ] **T3.14** Partner commission ledger (Pending/Approved/Paid): created from verified payments on approved invoices, reversed on refund, manual payout records. *(COM-01..04)* 🛑 Q-16
- [ ] **T3.15** Partner statements + commission reports (PDF/CSV). *(COM-03, RPT-01)*
- [ ] **T3.12** Phase 3 review + security audit (`security-auditor` agent) + E2E: invoice → link → pay (mock) → ledger → statement.

## Phase 4 — AI pricing & automation (PDF §14 Phase 4)
- [ ] **T4.01** Remaining rate cards on the T2.21 model (3PL moved to T2.21): China sourcing/logistics, VA packages, private-label project fees; seeded **unpublished**. *(AI-03, AI-05, CTRY-04)* 🛑 Q-03
- [ ] **T4.02** Public rate-card display on 3PL/VA/China/PL pages (published + effective only) + "custom quote" CTA. *(TPL-05)*
- [ ] **T4.03** FAQ management workflow: review dates, reviewer, bulk publish/unpublish, AI-usage stats. *(AI-02)*
- [ ] **T4.04** AI tools `get_rate`, `get_product_availability` (country-aware, published only), behind `aiPricingAnswers` flag. *(AI-01, AI-06)*
- [ ] **T4.05** AI eval suite v2: pricing accuracy, unconfigured price → handoff, no invented customs/timelines. *(AI-06, AI-07)*
- [ ] **T4.06** WhatsApp Business notifications (template messages) + per-event routing. *(ADM-04)* 🛑 Q-05
- [ ] **T4.07** CRM adapter (if chosen) for leads/RFQs. *(AI-08, INT-01)* 🛑 Q-06
- [ ] **T4.08** Reports: RFQs, customers, service enquiries, sales quotations, ledger balances, 3PL activity, payments, referral partners, commissions — filters + CSV. *(RPT-01)*
- [ ] **T4.09** Admin dashboard polish: KPIs, quick actions.
- [ ] **T4.10** Performance & cost review (caching, AI token use).
- [ ] **T4.11** *(Optional, quoted separately)* Arabic: enable `ar` locale, RTL QA, translatable content fields (`{ en, ar }`) in models + admin editors, AI Arabic replies. *(PAGE-05, OUT-06)*
- [ ] **T4.13** *(Optional, quoted separately)* Advanced partner dashboard; automated partner eKYC via a provider adapter. *(COM-05, OUT-08)*
- [ ] **T4.12** Phase 4 review.

## Phase 5 — Launch & handover
- [ ] **T5.01** Replace all `[PLACEHOLDER]` data with client data; script fails if any placeholder remains published.
- [ ] **T5.02** Production deploy (`docker-compose.prod.yml` on VPS, MongoDB Atlas / managed Redis if chosen), domain `binshahidnexus.com`, DNS, email SPF/DKIM/DMARC, `SITE_INDEXABLE=true` (live only) + submit the sitemap in Search Console.
- [ ] **T5.03** Backups verified: Mongo (Atlas backups or `mongodump` cron to off-site) + Redis AOF + media bucket — restore drill done, monitoring (Sentry, uptime). *(SEC-04)*
- [ ] **T5.04** Final traceability check: every row in `10-TRACEABILITY.md` ☑.
- [ ] **T5.05** Admin user guide (`docs/ADMIN-GUIDE.md`) + handover.
