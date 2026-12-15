# DECISIONS — Architecture Decision Records (ADR)

> Record every significant decision: what, why, alternatives. Claude Code adds an entry before changing stack or design rules.

## ADR-001 — Express + React + MongoDB + Redis + Docker (owner decision)
- **Status:** Accepted (decided by project owner, 21 Nov 2026). Replaces the earlier proposal of Next.js + Payload CMS + PostgreSQL.
- **Decision:** Node.js + Express 5 API, React frontends (`web` with React Router framework mode for SSR, `admin` as a Vite SPA), MongoDB via Mongoose, Redis (sessions, cache, rate limiting, BullMQ queues), everything containerised with Docker. TypeScript throughout, pnpm workspaces monorepo with a shared zod package.
- **Consequences:**
  - No ready-made CMS or admin. We build the admin dashboard, content editing, auth and RBAC ourselves (extra Phase 0 tasks T0.04, T0.05, T0.14). The shared table/form components keep that manageable.
  - MongoDB must run as a **replica set** so the ledger and payments can use multi-document transactions.
  - Integrity rules a SQL database would enforce (unique numbers, append-only ledger, references) are enforced by unique indexes, Mongoose hooks, transactions and tests.
  - The public site uses SSR so the SEO requirement (TECH-01) is still met with React.

## ADR-002 — Money as integer minor units
- **Status:** Accepted
- **Decision:** Store all amounts as integers (fils/halalas) + ISO currency. No floats.

## ADR-003 — Provider adapters for all third parties
- **Status:** Accepted
- **Decision:** Payments, email, WhatsApp, CRM, AI behind interfaces with mock implementations, because gateway/CRM are undecided (PDF §16).

## ADR-004 — AI answers through database tools only
- **Status:** Accepted
- **Decision:** The assistant never receives free-form knowledge; it calls tools that return only published, effective FAQ/rate data (PDF §11).

## ADR-005 — Append-only, per-currency ledger
- **Status:** Accepted
- **Decision:** Ledger entries are immutable (Mongoose hooks block update/delete, no update/delete routes); corrections via adjustment entries; balances per customer per currency via aggregation.

## ADR-006 — SSR for the public React site
- **Status:** Accepted
- **Decision:** `apps/web` uses React Router in framework mode with server rendering / pre-rendering for public pages. The customer portal can render on the client.
- **Why:** A client-only React SPA gets indexed poorly and loads slower on mobile. Marketing pages need SEO (PDF §13).
- **Alternative:** Vite SPA + pre-render plugin (simpler, weaker for dynamic product pages).

## ADR-007 — Sessions in Redis instead of JWT
- **Status:** Accepted
- **Decision:** httpOnly session cookies stored in Redis (connect-redis), separate cookies for admins and customers, CSRF protection.
- **Why:** Sessions can be revoked instantly (staff leaving, suspicious login), nothing sensitive is held in browser storage, and the setup is simpler to secure than refresh-token rotation.

## ADR-008 — Background jobs with BullMQ
- **Status:** Accepted
- **Decision:** Emails, WhatsApp, PDFs, CRM sync, notifications and payment-webhook processing run as BullMQ jobs in a separate `worker` container.
- **Why:** Fast API responses, automatic retries, and a crash doesn't lose work.

## ADR-009 — Data and settings conventions (doc consistency pass)
- **Status:** Accepted (21 Nov 2026, before T0.01)
- **Decision:**
  - MongoDB collection names are the kebab-case names in `03-DATA-MODEL.md`, set explicitly with the schema `collection` option (no Mongoose auto-pluralisation).
  - The `settings` collection is the runtime source of truth for feature flags; env vars like `CUSTOMER_PORTAL_ENABLED` only seed the initial value.
  - A payment amount/currency mismatch sets a separate `flagged` boolean (plus `flagReason`) and blocks invoice/ledger posting until accounts review; payment statuses stay exactly Pending, Paid, Failed, Refunded.
  - `payment-links` carry a random unique `token` used in the pay URL.
  - Tests live next to the code (`*.test.ts`); `apps/api/tests/` holds shared helpers and cross-module integration/access suites; `tests/e2e` and `tests/ai-evals` stay at the repo root.
  - Docker images use the latest stable major version, pinned to that major in compose (not hard-coded to v7).
- **Why:** The docs contradicted each other on these points; settling them before Phase 0 avoids rework.

## ADR-010 — Stack finalised and versions locked
- **Status:** Accepted (21 Nov 2026, before T0.01). Full table: `02-ARCHITECTURE.md` §1a.
- **Decision:** Node 26 LTS · pnpm 12 · TypeScript 6.0 · ESM · Express 5 · Mongoose 9 / MongoDB 9.0 · Redis 8 · BullMQ 6 · zod 4 · React 19 · React Router 8 · Vite 8 · Tailwind 4 · Vitest 5 · Playwright · Caddy 2. Caret-pinned on these majors, with the lockfile committed.
- **Choices this settles:**
  - **TypeScript 6, not 7:** typescript-eslint 8 supports only TypeScript `<6.1`. Revisit when it supports 7.
  - **RustFS replaces MinIO for dev S3:** MinIO no longer publishes Docker images. RustFS is S3-compatible on the same ports (9000/9001). Production still uses R2/S3 through the storage adapter, so this is dev-only.
  - **No express-mongo-sanitize:** it rewrites `req.query`, which is read-only in Express 5, and is barely maintained. Instead: Mongoose `sanitizeFilter` + `strictQuery`, zod-parsed input only, and a `rejectOperatorKeys` middleware.
  - **CSRF with csrf-sync** (session-based synchronizer token), because csurf is deprecated.
  - **Redis clients:** node-redis for sessions, cache and rate limits (connect-redis 11 requires it); ioredis only inside BullMQ.
  - **Email:** SMTP/nodemailer → Mailpit in dev; Resend in staging/production (SMTP adapter stays available).
  - **Tests:** Testcontainers (Mongo replica set + Redis) for API integration tests; GitHub Actions for CI (assumes a GitHub repo).
  - **Reverse proxy:** Caddy 2 (Nginx dropped).
  - **Docker base image:** `node:26-slim` (Debian) for native modules. pnpm is installed with npm, because Node 26 doesn't ship corepack.
- **Alternatives considered:** TS 7 with linting that skips type information (loses safety checks); SeaweedFS or Garage instead of RustFS (no MinIO-style console); Node 24 LTS (older, support ends Apr 2028).

## ADR-011 — Public website frontend built before the API (owner request)
- **Status:** Accepted (21 Nov 2026).
- **Decision:** Build `apps/web` first with a mock data layer, so the owner can review the design and flows early. Each roadmap task still has to be finished on the backend side before it's ticked.
- **Details:**
  - Theme: ink navy `#0B1F3A`, saffron `#D4A24C`, sand `#FAF7F2`; Plus Jakarta Sans (headings) + Inter (body), self-hosted via @fontsource. Placeholder brand until Q-12.
  - Market selection is an httpOnly cookie read by the root loader, so catalogue filtering happens on the server (SSR, CAT-01).
  - RFQ basket in localStorage, one basket per market, until T2.05.
  - Form submissions are mocked (`app/lib/submit.ts`) and clearly labelled as preview; nothing is sent.
  - Chat widget gives no answers until the assistant API and its database tools exist (AI-06); it offers WhatsApp handoff and a lead form.
  - JSON-LD goes through the route `meta` export (`script:ld+json`).
- **Consequence:** Phase 0 tasks T0.01/T0.02/T0.06 are partly done (web only); api and admin are still to scaffold.

## ADR-012 — AI assistant v1 design (T1.12)
- **Status:** Accepted (23 Nov 2026).
- **Decision:** The chat endpoint runs a manual tool loop over the `AiProvider` adapter and returns the whole reply as JSON instead of streaming it.
- **Why:** docs/05 requires a post-check on every reply (currency amounts not in tool results, blocked terms). A streamed reply would reach the customer before the check, so v1 checks first and then sends. Replies are capped at ~120 words, so the wait is short.
- **Details:**
  - Model: `ai-settings.model`, default `claude-opus-5-5` at low effort; the stable system prompt is cached; server-side refusal fallback (`fallbacks: "default"`) on models that support it.
  - Tools v1: `search_faqs` (published only, filtered in the query), `create_lead` (same zod schema as the lead form; requires the customer's consent), `handoff_to_human`. `get_rate` and `get_product_availability` come in Phase 4.
  - Guardrails: an unsupported amount or blocked term replaces the reply with the handoff message and flags the session. "guarantee" is allowed only when negated ("we can't guarantee approval"), so correct refusals aren't blocked.
  - Sessions are identified by a random token (only its hash is stored); transcripts strip card-number-like strings.
  - Env `AI_MODEL` and `AI_MONTHLY_BUDGET_USD` were removed: the admin setting is the single source.
- **Consequence:** If streaming becomes important, stream only after the check passes, or stream with a hold-back buffer.

## ADR-013 — Updated scope: BinShahid Nexus (27 Nov 2026)
- **Status:** Accepted (27 Nov 2026).
- **Context:** The owner supplied `docs/source/BinShahidNexus_Website_Development_Scope.pdf`, which replaces the first scope. Full diff in `docs/reviews/SCOPE-CHANGE-2026-11-27.md`.
- **Decisions:**
  - Rename to **BinShahid Nexus** / `binshahidnexus.com` everywhere (code, seed, docs, env example).
  - Prices are **login-only**: the catalogue service takes a `PriceViewer` (`visitor` | `customer`); all public routes are `visitor` until customer login (T2.14). The `showPricesPublic` flag is removed. Per-offer `showPrice` stays (whether a logged-in customer may see that price). RFQs still snapshot the indicative price for the sales team only.
  - Settings reads merge new default fields into stored documents and strip removed ones, so adding fields (e.g. `social.facebook`) needs no migration.
  - VA packages are exactly Basic / Standard / Premium with an optional monthly price per market (minor units); the seed migrates the old format once.
  - 3PL page is "Coming Soon" in Phase 1 (no form or rates); 3PL services, rate card and operations move to Phase 2.
  - New modules (customer login and categories, special offers, referral partners with manual KYC, points, commission ledger, success stories) are planned in the roadmap with safe defaults (Q-16–Q-21).
- **Consequence:** Phase 1 gains T1.22–T1.27; Phase 2 gains T2.14–T2.22; Phase 3 gains T3.13–T3.15.

## ADR-014 — Client brand system (1 Dec 2026)
- **Status:** Accepted (1 Dec 2026). Supersedes the placeholder theme in ADR-011.
- **Context:** The owner supplied the brand and design guide, logo files and a product page sample (`docs/source/BinShahidNexus_Brand_Design_Guide.pdf`, `docs/source/BinShahidNexus_Product_Page_Sample.pdf`, files in `docs/brand/`). The functional scope inside the guide is the same as the 27 Nov scope (ADR-013).
- **Decisions:**
  - Logo: the supplied SVGs are used as-is (`/brand/logo-primary.svg` on white/sand, `logo-reversed.svg` on navy, `icon.svg` for favicons); never redrawn, recoloured or below 140 px wide.
  - Colours: Navy `#0B2545`, Trade Teal `#0F766E`, Light Teal `#5EC4B6` (on navy only), Gulf Gold `#D9A441` (never text on white), Sand `#F6F2EA`, Charcoal `#1F2933`. Token names in `theme.css` are unchanged (ink = navy, saffron = gold) so components don't need renaming.
  - Typography: Inter only (Plus Jakarta Sans removed); H1 34/52 px, H2 26/32 px, H3 18/20 px.
  - Components: gold primary buttons with navy text; teal-outline secondary (light-teal border on navy); buttons and inputs ≥ 44 px, 8 px radius; cards 12 px; inputs with a 1 px `#7B8794` border and a 2 px teal focus outline; content width 1200 px.
  - Header: one line on desktop (≥ 1024 px) with service pages under a "Services" menu; the 11 PAGE-06 labels are unchanged. The separate header "Request a quote" button was dropped (it duplicated "Contact / Request a Quote").
  - Not built yet: the header "Login" button and the sample's logged-in product view wait for customer login (T2.14, Q-04). Supply model stays one per RFQ (scope §3); the product page will only pre-select it.


## ADR-015 — Hosting on Vercel + Render (1 Dec 2026)
- **Status:** Accepted (1 Dec 2026). The self-hosted `docker-compose.prod.yml` + Caddy stack stays as an alternative.
- **Context:** The owner wants the site on Vercel. The website (SSR) and admin (SPA) fit Vercel. The API also runs a BullMQ worker that must run all the time, which Vercel functions can't do; moving background jobs off BullMQ would break ADR-010.
- **Decisions:**
  - `apps/web` and `apps/admin` deploy as two Vercel projects from the monorepo (`vercel.json` in each). Zero-config React Router build (no `@vercel/react-router` dependency for now).
  - Admin keeps a same-origin API: Vercel rewrites `/v1/*` to `api.binshahidnexus.com` (same as Caddy did).
  - API + worker run on Render from `docker/api.Dockerfile` (`render.yaml`), with Render Key Value as Redis (`noeviction`, private network). Railway was rejected because its builder needs service-specific cache-mount IDs in the Dockerfile.
  - MongoDB on Atlas, files on Cloudflare R2. Domains: `binshahidnexus.com`, `admin.`, `api.`.
- **Consequence:** `docs/DEPLOYMENT.md` holds the steps and env vars. Render Key Value is Valkey (Redis-compatible); BullMQ supports it.

## ADR-016 — Amazon FBA and Noon FBN are part of Wholesale Products; private label removed (11 Dec 2026)
- **Status:** Accepted (owner request, 11 Dec 2026); the eligibility filter and check were removed by ADR-018. Changes PAGE-06, PAGE-08, MKT-01 and MKT-02; removes PL-01 to PL-04.
- **Context:** The owner doesn't want separate Amazon FBA and Noon FBN services: they are ways of buying wholesale products.
- **Decisions:**
  - The two pages, menu items, home cards and CMS entries are removed; navigation has 7 labels. `/amazon-fba` and `/noon-fbn` redirect (301) to `/wholesale-products?supply=…`.
  - Wholesale Products gets an "Amazon FBA eligible / Noon FBN eligible" filter, the wholesale and FBA/FBN FAQs, and keeps the supply-model comparison.
  - The three supply models are unchanged. The RFQ form asks for preparation options when Amazon FBA or Noon FBN is chosen, and the server rejects products that aren't eligible. This replaces the separate request form.
  - Private label (Amazon and Noon) is no longer offered: pages, menu and footer links, cards, form options and CMS entries are removed, and its FAQs are hidden from the site and the AI assistant. Old URLs redirect to Contact. Existing enquiries and leads still show in the admin.
- **Consequence:** the `fba_fbn` enquiry type stays in the API and admin so existing enquiries, FAQs and stories still work. Old CMS documents stay in the database but are hidden.

## ADR-017 — Customer accounts (T2.14, 11 Dec 2026)
- **Status:** Accepted (owner request, 11 Dec 2026). Covers CUST-03 and the login half of SEC-01; the finance portal (T3.08, Q-04) is separate.
- **Decisions:**
  - Sign-up asks for first name, last name, email, phone, country (UAE or KSA) and address, plus a password (10+ characters) and the terms. The account works once the emailed link is confirmed; signing in with Google counts as confirmation because Google has verified the address.
  - "Continue with Google" is an authorization code flow with PKCE, state and nonce, run by the API behind `adapters/google` (no new package). The button is hidden on the live site until `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Redirect URI: `<API_URL>/v1/portal/auth/google/callback`.
  - Signing in with Google for an unconfirmed email/password account removes that password and its links, so nobody can prepare an account under someone else's address.
  - Sessions: a separate httpOnly cookie limited to `/v1/portal`, stored in Redis under `sess:customer:`, 7 days. A password reset or deactivation ends every session at once (`sessionVersion`).
  - Register, resend and forgot-password always answer the same, so they don't reveal who has an account.
  - Emailed tokens travel in the URL fragment (`#token=`), are stored as SHA-256 hashes, work once, and expire after 24 hours (verify) or 1 hour (reset). Confirming needs a click, so mail scanners can't use the link up.
  - Prices load in the browser after sign-in (`/v1/portal/catalogue/products`); server-rendered pages never contain them (CAT-02).
- **Consequence:** live sign-up needs a real email provider. `binshahidnexus.com` was verified in Resend (Ireland) on 11 Dec 2026 and `render.yaml` uses `EMAIL_PROVIDER=resend`.

## ADR-018 — No marketplace eligibility: every product can be requested for FBA and FBN (15 Dec 2026)
- **Status:** Accepted (owner request, 15 Dec 2026). Changes MKT-01 and MKT-04; replaces the eligibility filter and check from ADR-016.
- **Decisions:**
  - `fbaEligible` and `fbnEligible` are removed from products, the shared schema, the public API and the seed. The catalogue filter, product badges, RFQ warnings, the server's `not_eligible` check and `GET /v1/public/catalogue/eligible` are gone.
  - `/amazon-fba` and `/noon-fbn` redirect (301) to `/wholesale-products`.
  - The three supply models, preparation options, MOQ and market availability checks are unchanged.
- **Consequence:** the site never says Amazon or Noon will accept a product. The marketplace disclaimer now shows on every product page.
