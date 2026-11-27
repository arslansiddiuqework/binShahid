# PROGRESS — living status log

> Claude Code updates this file at the end of **every** task and every session. Newest entry on top.
> A new session should read this file first to know where things stand.

## Current status
- **Phase:** 0 complete → 1 (website launch) in progress — **scope updated 27 Nov 2026 (BinShahid Nexus, see `reviews/SCOPE-CHANGE-2026-11-27.md`)**
- **Next task:** T1.15 SEO, T1.16 analytics, T1.19 security headers/CSP (allow YouTube/Vimeo frames), T1.17, T1.18, then T1.13 (evals need an `ANTHROPIC_API_KEY` in `.env`) and T1.21
- **Built so far:** fully working public website (catalogue, RFQs, all enquiry forms, chat leads) on the API; admin for submissions; Docker dev stack
- **Blocked on client:** Q-01, Q-02, Q-04, Q-05, Q-12, Q-16–Q-21 (see `09-OPEN-QUESTIONS.md`)

## Log

### 2026-11-27 — T1.27 Client Success Stories
- Done: shared `storyInputSchema` + `parseVideoUrl` (YouTube/Vimeo only, https, strict host match); `success-stories` model (unique slug; publishing without recorded consent is refused by zod and by a model hook); service with Redis cache cleared on every change and audit entries (`success_story`); public `GET /v1/public/success-stories`, `/:slug`, `/:slug/screenshots/:n` (image bytes streamed by the API only for published stories, so the bucket stays private); admin CRUD for content editors. Storage adapter gained `get()`.
- Admin **Success stories** screen: title/slug, client name with "show name" switch, service, market, summary/body, video link, screenshots picked from the media library (images only) with alt + caption, written-consent block (confirmed, date, reference), status, order.
- Website: `/success-stories` (cards, empty state) and `/success-stories/:slug` (inline video, paragraphs, screenshots); Home section shows up to 3 published stories; footer link; sitemap includes stories; results disclaimer on every view. Video is a click-to-play facade: the privacy-enhanced YouTube/Vimeo iframe loads only after the visitor presses play.
- Seed: 2 `[PLACEHOLDER]` drafts (Q-17). Uploaded video files wait for Q-18.
- Tests: `stories.int.test.ts` (6: consent required, media required, YouTube/Vimeo only, images from the library only, publish/hide name/serve screenshot/audit/duplicate slug 409, unpublish clears cache, role checks); `parseVideoUrl` unit tests; content lint now accepts "not a guarantee". `pnpm check` green; integration 75/75; E2E 60/60 (one RFQ-flow run failed once under parallel load and passed on rerun).
- Browser: list at 375px, video plays inline, story page and Home section at desktop with a temporary `[TEST]` story (removed afterwards). Admin screen not opened in the browser (sign-in needs the dev password, which I can't read here).
- Note for T1.19: the website CSP must allow `frame-src https://www.youtube-nocookie.com https://player.vimeo.com` and `img-src` for the API origin.

### 2026-11-27 — Updated scope (BinShahid Nexus): docs re-planned; T1.22–T1.26 done
- Scope: new PDF saved to `docs/source/`; change review in `docs/reviews/SCOPE-CHANGE-2026-11-27.md`; PRD (PAGE-09, SOC-01, STORY-01..05, CUST-03, PRC-*, OFR-*, PTS-*, REF-*, COM-*, AI-11, OUT-07/08), roadmap re-phased (T1.22–T1.27, T2.14–T2.22, T3.13–T3.15, T4.13), traceability, data model, content rules C-14..C-17, open questions Q-14 answered + Q-16..Q-21, ADR-013.
- T1.22 rebrand: BinShahid Nexus / binshahidnexus.com in code, seed, `.env.example`, docs, logo. Dev DB settings/content renamed with a one-off update.
- T1.23 prices login-only: public catalogue API never returns prices (`PriceViewer`), `showPricesPublic` removed; product page shows "Prices for registered customers" with Get a Quote / WhatsApp / Ask our assistant (opens the chat); basket hides totals without prices; AI rule 11 + eval case 13; FAQ wording.
- T1.24 3PL Coming Soon page (no form, no rates) + "Coming soon" badge on the home tile.
- T1.25 VA packages Basic / Standard / Premium with optional monthly price per market (admin editor with money input → minor units); seed migrates the old format.
- T1.26 social links: Facebook added; links in the footer and on Contact, hidden when empty, https only. Settings reads now fill new default fields.
- Tests: `pnpm check` green (shared 13, web 6, admin 3, api 42); integration 67 + new settings default-merge and VA package tests; E2E 54/54 at 375/768/1280 against the Docker stack. Browser: product page at 375px, 3PL at 375px, VA at 768px, footer social links at 375px.
- Note: the local stack needs `MONGO_HOST_PORT=27018 ADMIN_PORT=5174` here because another project uses 27017 and 5173.

### 2026-11-23 — T1.12 AI chatbot v1; T1.13 eval suite built (not yet run)
- Done: Claude adapter (`adapters/ai/claude.ts`, @anthropic-ai/sdk 1.x) behind `AiProvider`; `POST /v1/public/chat` (chat rate limit, Turnstile on first message); tools `search_faqs`, `create_lead`, `handoff_to_human`; system prompt in `apps/api/src/ai/system-prompt.ts`; guardrails (`ai/guardrails.ts`); `chat-sessions` transcripts with token/cost tracking; monthly budget counter in Redis; per-session message cap; admin **AI chats** screen for sales (flags, leads, cost, transcript). Website widget is now a real conversation, falling back to WhatsApp + the lead form when the assistant is off, over budget or at its limit. Design notes in ADR-012.
- Tests: `chat.int.test.ts` (7: disabled state, FAQ-only answers with drafts hidden, invented price and "GCC" replaced + flagged, lead only with consent and linked to the session, session limit and budget, card numbers stripped, sales-only transcripts); `guardrails.test.ts` (3). Browser: widget at 375px (conversation + unavailable state); CMS edit via TipTap reached the website.
- T1.13: `tests/ai-evals/cases.yaml` (12 cases from docs/05; case 2 waits for `get_rate` in Phase 4) + `faqs.yaml` fixtures; `pnpm ai:eval` runs them against the real Claude API and writes `tests/ai-evals/last-report.json`. Not run yet — costs real API usage, waiting for the owner's OK. A reply replaced by a guardrail counts as a failure, so the gate measures the model, not just the filter.
- Fix: admin Content "Saved" message no longer disappears after the list refetches.
- Note: Docker dev containers need `docker compose run --rm deps` after new packages; the npm registry was very slow today.

### 2026-11-22 — T1.01 CMS for service, About and legal pages
- Done: `services` and `pages` collections (unique `key`, content validated by shared zod schemas in `packages/shared/src/schemas/content.ts`); `GET /v1/public/services/:key`, `GET /v1/public/pages/:key` (Redis-cached, cleared on save); `GET /v1/admin/content`, `PUT /v1/admin/content/services/:key` and `/pages/:key` for content editors (CSRF, audit entries `service`/`page`); rich text sanitised with sanitize-html against an allow-list (`apps/api/src/lib/sanitize.ts`); seed copies the current website copy into the CMS without overwriting edits. Website service, About and legal pages read CMS content and fall back to `en.json` if the API is down. Admin **Content** screen with TipTap editor (headings, lists, links, quotes), item lists for highlights/process steps, VA packages, legal "draft" switch.
- Decision: content is structured per page (fields) rather than free-form blocks, so layouts stay consistent; required disclaimers stay in code and can't be edited away (docs/07).
- Tests: `content.int.test.ts` (public read, 404/400, editor update + cache clear + audit, invalid content 400, XSS sanitised, role checks).

### 2026-11-22 — T0.15 production images built and smoke-tested — Phase 0 complete
- Done: api, web and caddy images build (BuildKit pnpm cache). Smoke test on the dev network with production env and a read-only filesystem: API `/v1/health/ready` → mongo + redis true; worker heartbeat healthy; web SSR renders 9 UAE products from the production API; containers run as `node`; `dist/seed/create-admin.js` bundled; `caddy validate` passes with the production Caddyfile; admin SPA served from `/srv/admin`.
- Phase 0: all 15 tasks ticked; review updated (`docs/reviews/PHASE-0-REVIEW.md`).

### 2026-11-22 — Public website fully working on the API (owner request)
- Done:
  - **API:** products + product-categories (T2.02 models, public catalogue endpoints, Redis cache, `[PLACEHOLDER]` catalogue moved to the API seed); sequential references via `counters` (`RFQ-AE-2026-000001`, `SR-SA-2026-000001`); `POST /v1/public/enquiries` (all 7 forms), `/rfqs` (server-side MOQ, market and eligibility checks, indicative price snapshot), `/leads`; attachments checked by bytes; Turnstile verification when a key is set; forms/chat rate limits; email jobs through the worker (team notification + customer confirmation) (T1.07, T1.14, T2.06).
  - **Website:** catalogue, product pages, eligible FBA/FBN products, contact details, WhatsApp and feature flags come from the API; all forms and the chat lead form submit for real with confirmation references; preview mode removed; market buttons are real forms (work before JavaScript loads).
  - **Admin:** RFQs, service enquiries (list, filters, search, detail, status changes with history, attachments), chat leads (inline status), products (read-only) (T2.07 core).
  - **Docker dev (T0.11):** every service runs in compose; seed runs in the API container; website SSR calls the API over the internal network.
- Tests: `pnpm check` green (unit: shared 10, web 6, admin 3, api 38); integration 47/47 (catalogue, RFQ, enquiries, leads, admin workflow, rate limits); E2E 51/51 against the Docker stack (incl. real RFQ + enquiry submissions); Mailpit received team + customer emails for every RFQ/enquiry.
- Not done yet: product create/edit/images/CSV in admin (T2.02/T2.12), server-side basket persistence (CAT-03 server part), RFQ assignment + internal notes (T2.07), quotations (T2.09+), CMS-editable pages (T1.01), FAQs (T1.04), AI chatbot answers (T1.12), OG images/analytics (T1.15/T1.16), production image build (T0.15).
- Local note: this machine uses `MONGO_HOST_PORT=27018` and `ADMIN_PORT=5174` because 27017 and 5173 are used by other projects.

### 2026-11-22 — Admin app verified against the live API; T0.04, T0.05, T0.06, T0.10, T0.14 done
- Done: admin SPA tested in the browser against the API + MongoDB 9.0 (replica set) + Redis 8 in Docker: sign-in, role-based menu (content editor vs super admin), settings validation + save, read-only flags for non-editors, forced 2FA enrolment for super_admin/accounts (QR + manual key), admin users table. 2FA now **required** for super_admin and accounts (API returns `totp_enrollment_required`; UI routes to Account security). Per-account login lockout (10 failed per email / 15 min) on top of the per-IP limit. Admin i18n test + `<html dir>` sync (T0.06). `docs/DEPLOY.md` staging/production guide (T0.10); `create-admin` included in the API production bundle. Docker host ports configurable (`WEB_PORT`, `ADMIN_PORT`, `API_HOST_PORT`, `MONGO_HOST_PORT`, `REDIS_HOST_PORT`) because 27017 and 5173 are used by other projects on this machine. Self-hosted Redis refuses to start without `REDIS_PASSWORD`.
- Tests: `pnpm check` green (unit: shared 10, web 7, admin 3, api 35); integration 31/31; `pnpm audit --prod` clean (2 moderate in dev-only Testcontainers → minimatch).
- Local test accounts: `.dev-credentials.local` (git-ignored) — dev super admin (2FA on, secret included) and dev content editor.
- Pending: dev image build (pnpm 12's native binary crashed with exit 139 in `node:26-slim`; investigating), production image builds (T0.11, T0.15), Phase 0 review document.

### 2026-11-21 — WIP: admin app shell, Docker dev + prod files (not yet verified end to end)
- Done (code, typecheck/lint/build green): admin SPA (login with 2FA step, role-based sidebar, CSRF-aware API client, DataTable on TanStack Table v9, settings screens for all 6 keys, media library, admin users, 2FA setup with QR); `docker-compose.yml` (mongo rs0 auto-init, redis, RustFS, Mailpit, api, worker, web, admin; localhost-only ports); production Dockerfiles (multi-stage, non-root), `docker/Caddyfile` (HTTPS + security headers, admin served same-origin with /v1 proxy), `docker-compose.prod.yml` (validated with `docker compose config`).
- Not yet verified: `docker compose up` (image pulls still running on a slow connection), admin app against the live API, production image builds. T0.04/T0.05/T0.06/T0.11/T0.14/T0.15 stay unticked until verified.

### 2026-11-21 — T0.03 testing & CI complete, T0.04 settings/media, T0.09 seed + create-admin
- Done: Playwright E2E (12 pages, nav labels, 404, full RFQ flow, CHN-04 flags) at 375/768/1280; E2E typecheck in `pnpm check`. T0.04 API (settings store + cache + per-key roles + public subset; media uploads with byte-level type check and required alt text). T0.09 `pnpm seed` (settings defaults + `[PLACEHOLDER]` company details, refuses production, idempotent) and `pnpm create-admin` (hidden password prompt or `CREATE_ADMIN_PASSWORD`, argon2id, lower-cased email).
- Tests: `pnpm check` green (unit: shared 10, web 7, api 35); `pnpm test:integration` 28/28; `pnpm test:e2e` 48/48. Seed and create-admin run against a temporary MongoDB 9.0 replica set: defaults once, re-run unchanged, duplicate and short-password rejected, production seed refused.
- Notes: T0.04's admin settings screens and T0.05's login screen land with the admin shell (T0.14). Catalogue/FAQ/rate-card placeholders are seeded by T2.02/T1.04/T4.01.

### 2026-11-21 — T0.10 (env), T0.12 API foundation, T0.13 Redis, T0.07 adapters, T0.05 auth API
- Done:
  - **T0.10 (partly):** zod-validated env at startup (`config/env.ts`); errors list variable names only; production requires secrets + CORS origins. README/staging skeleton still pending (with T0.15).
  - **T0.12:** pino logs with redaction, request ids, helmet, CORS allow-list (web + admin), `rejectOperatorKeys` + Mongoose `sanitizeFilter`/`strictQuery`, `validate()` → `req.validated`, standard error shape (incl. validation details, CSRF, malformed JSON), pagination (max 100) + allow-listed sort, OpenAPI 3.1 at `/v1/openapi.json`, `/v1/health/ready`.
  - **T0.13:** node-redis client, JSON cache with prefix invalidation, Redis-backed rate limits (login/forms/chat/webhook), six BullMQ queues with retries + `worker.ts` (ioredis inside BullMQ only).
  - **T0.07:** adapter interfaces + mocks for payments (HMAC-signed mock webhooks), email (SMTP/Mailpit, Resend, mock), WhatsApp, CRM, AI, storage (S3/RustFS); `docs/INTEGRATIONS.md`.
  - **T0.05 (API side):** `admins` model (argon2id, encrypted TOTP secret, replay-protected TOTP), Redis sessions (`sess:admin:*`, httpOnly/SameSite=Lax/Path=/v1/admin), csrf-sync, login rate limit, session regeneration on login, `requireAdmin` (re-checks admin each request) and `requireRole`. Admin login screen comes with T0.14.
  - **T0.03 (integration part):** Testcontainers (MongoDB 9.0 replica set + Redis 8), GitHub Actions workflow; Playwright installed, E2E run pending (browser download).
- Tests: `pnpm check` green — 49 unit tests (shared 10, web 7, api 32). `pnpm test:integration` — 17 tests against real MongoDB + Redis (transactions/rollback/atomic counters, cache, BullMQ processing + retry, login/logout/CSRF/rate limit/disabled admin/role checks/2FA with replay protection).
- Notes: pnpm 12 blocks install scripts — allowed `esbuild`, `argon2`; explicitly blocked optional ones (`cpu-features`, `protobufjs`, `ssh2`, `msgpackr-extract`). Docker CLI lives at `/Applications/Docker.app/Contents/Resources/bin` (not on PATH by default); Testcontainers needs `DOCKER_HOST=unix://$HOME/.docker/run/docker.sock` locally.

### 2026-11-21 — T0.02 Tailwind + shadcn/ui + design tokens
- Done: design tokens moved to one shared file, `packages/shared/src/styles/theme.css` (brand palette + shadcn semantic tokens: background, foreground, primary, secondary, muted, accent, destructive, border, input, ring, radius). `apps/web` and `apps/admin` both import it. Web `text-muted` renamed to `text-muted-foreground` (shadcn naming; same colour). Tailwind 4 + fonts + Radix/cva/lucide set up in admin, `components.json` added to both apps for the shadcn CLI. Admin sample page shows palette, semantic tokens, buttons, a field and RFQ status chips.
- Files: `packages/shared/src/styles/theme.css`, `packages/shared/package.json`, `apps/web/app/app.css`, `apps/web/components.json`, web components (class rename), `apps/admin/**`, docs
- Tests: `pnpm check` green; both apps build. Browser: admin sample page renders the tokens with no console errors; website unchanged (body `rgb(250,247,242)`, muted text `rgb(91,101,118)`).
- Notes: brand colours are still placeholders (Q-12) — change them in one place, `theme.css`.

### 2026-11-21 — T0.01 Monorepo scaffold complete
- Done: `apps/api` (Express 5, TypeScript, ESM; `createApp()` + `server.ts` with graceful shutdown; `GET /v1/health`; standard `{ error: { code, message } }` 404/500 shape; tsup bundle to `dist/`), `apps/admin` (React 19 + Vite 8 SPA shell with i18n `en.json`, noindex). Root scripts `dev:web`, `dev:api`, `dev:admin`, `build`, `check`. pnpm 12 `allowBuilds` for esbuild.
- Files: `apps/api/**`, `apps/admin/**`, `package.json`, `pnpm-workspace.yaml`, `.env.example` (`API_PORT`), `docs/02-ARCHITECTURE.md` (allowBuilds note)
- Tests: `pnpm build` builds web, api and admin; `pnpm check` green (19 tests: shared 10, web 7, api 2). Built API served `GET /v1/health` → `{"status":"ok","service":"api","version":"0.1.0","markets":["AE","SA"]}`.
- Notes / follow-ups: env validation with zod, pino, helmet, CORS and mongo hardening are T0.12; Docker files are T0.11; admin styling is T0.02/T0.14.

### 2026-11-21 — Public website frontend (owner-requested, ahead of roadmap order)
- Done: `apps/web` built with React Router 8 (SSR), Tailwind 4, i18next, react-hook-form + zod. Theme "ink navy, saffron and sand" (Plus Jakarta Sans + Inter, self-hosted). Pages: Home, About Us, Wholesale catalogue (market gate, search, categories), product page (tiers, MOQ, add to RFQ), RFQ basket, RFQ submit (3 supply models), RFQ confirmation, 7 service pages (process steps, FAQs, disclaimers, service-specific forms), Contact / Request a Quote, enquiry confirmation, 4 draft legal pages, 404, robots.txt, sitemap.xml. Header with all 11 PAGE-06 labels (two-line wrap at 1280px, mobile sheet below), UAE/KSA selector (cookie), WhatsApp click-to-chat, chat widget shell (WhatsApp + lead form only, no AI answers yet), cookie banner, preview banner.
- Also: monorepo root (pnpm 12, TS 6.0, ESLint 10 flat config, Prettier), `packages/shared` (enums, money, zod schemas + tests), git initialised. Root `pnpm check` works.
- Files: `apps/web/**`, `packages/shared/**`, root `package.json`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc.json`, `.nvmrc`, `.env.example` (web vars), `.claude/launch.json`
- Tests: `pnpm check` green — typecheck (shared + web), lint, 17 tests (money, schemas, content lint for GCC/guarantee/Shopify/flag-gated services/placeholders/nav labels, i18n key coverage). Browser checks at 375 / 768 / 1280: no horizontal overflow on any page; MOQ validation, tier pricing, basket, RFQ validation + submit, market switching, mobile menu and chat widget verified.
- Notes / follow-ups:
  - Forms run in **preview mode**: nothing is sent; references are `PREVIEW-…`. Wire to `/v1/public/*` in T1.07 / T2.06.
  - Catalogue is `[PLACEHOLDER]` mock data in `apps/web/app/lib/catalogue.server.ts` until the products API (T2.02).
  - RFQ basket is browser-only (localStorage, one per market) until T2.05 adds server persistence.
  - Turnstile, analytics, real images/logo (Q-12), WhatsApp number (Q-05), contact details still pending.
  - Lighthouse not run yet (T1.18). Docker files not created yet (T0.11).
  - Dev server: run `pnpm dev:web` (Node 26 via nvm). The `.claude/launch.json` preview attaches to http://localhost:3000.

### 2026-11-21 — Stack finalised (ADR-010)
- Done: locked every stack component to a major version after checking npm, Docker Hub and endoflife.date; settled the remaining open choices (Caddy, Resend+SMTP, Testcontainers, GitHub Actions); replaced MinIO with RustFS for dev S3 (MinIO no longer publishes Docker images); replaced express-mongo-sanitize (doesn't work with Express 5) with Mongoose `sanitizeFilter` + `rejectOperatorKeys`; TypeScript held at 6.0 for typescript-eslint.
- Files: `docs/02-ARCHITECTURE.md` (§1a version lock, stack table, Docker table, rule 8), `docs/DECISIONS.md`, `CLAUDE.md`, `docs/04-ROADMAP.md`, `docs/08-SECURITY-CHECKLIST.md`, `.claude/agents/security-auditor.md`, `.env.example`, `START_HERE.md`
- Tests: n/a (docs only)
- Notes / follow-ups: install Node 26 LTS and pnpm 12 locally before T0.01 (machine has Node 20, no pnpm/Docker).

### 2026-11-21 — Docs consistency pass (before T0.01)
- Done: project structure review; fixed contradictions between docs (ADR-009).
  - `payment-links.token` field defined; `payments.flagged`/`flagReason` boolean instead of a "flagged" status; `invoices.allowPartial` added; extra indexes.
  - Collection names: explicit kebab-case via schema `collection` option; `auditlogs` → `audit-logs`.
  - Feature-flag precedence: `settings` collection wins; env vars seed only (`.env.example`, Q-04 default updated).
  - Test locations defined (`02-ARCHITECTURE.md` §3a); `routes/`, `lib/`, `tests/` added to the API tree.
  - Mongo/Redis images: latest stable major instead of hard-coded v7; admin page list aligned; ADRs reordered.
- Files: `docs/02-ARCHITECTURE.md`, `docs/03-DATA-MODEL.md`, `docs/06-PAYMENTS-LEDGER-SPEC.md`, `docs/09-OPEN-QUESTIONS.md`, `docs/DECISIONS.md`, `apps/api/README.md`, `.env.example`
- Tests: n/a (docs only)
- Notes / follow-ups: before T0.01 the owner needs to `git init`, install pnpm + Docker, and move to the current Node LTS. `.claude/settings.json` tightened: `cat`/`grep` no longer auto-allowed (use Read/Grep tools, which honour the `.env` deny); `.env` read-deny covers all common variants at any depth; `docker compose exec/run`, `node`, `npx`, `pnpm add/dlx/exec`, recursive `rm`, branch deletes and `git clean/restore` now ask; more `rm -rf` spellings, force-push variants and `down --volumes` denied. Permission rules are a safety net, not a sandbox.

<!-- Template:
### YYYY-MM-DD — T#.## <task title>
- Done: …
- Files: …
- Tests: … (command + result)
- Notes / follow-ups: …
-->
