# PROGRESS — living status log

> Claude Code updates this file at the end of **every** task and every session. Newest entry on top.
> A new session should read this file first to know where things stand.

## Current status
- **Phase:** 0 complete → 1 (website launch) in progress — **scope updated 27 Nov 2026 (BinShahid Nexus, see `reviews/SCOPE-CHANGE-2026-11-27.md`)**
- **Next task:** T1.13 (evals need an `ANTHROPIC_API_KEY` in `.env`) — closes Phase 1 · then T1.28 (audit follow-ups, before production) and Phase 2 (T2.02)
- **Built so far:** fully working public website (catalogue, RFQs, all enquiry forms, chat leads) on the API; admin for submissions; Docker dev stack
- **Blocked on client:** Q-01, Q-02, Q-04, Q-05, Q-12, Q-16–Q-21 (see `09-OPEN-QUESTIONS.md`)

## Log

### 2026-12-16 — Live admin account, notification emails fixed
- First live super admin created, 2FA on; every main admin screen opens on the live site.
- Fixed: Settings → Notifications said "Saved" but dropped the addresses (event keys contain a dot, which react-hook-form reads as a nested path). Typing mistakes now show an error. New admin E2E test.
- Open on the live site: file storage is still `mock` (uploads lost on restart), the Content screen is empty so placeholder page text can't be replaced, product editing (T2.02), contact details, AI key.

### 2026-12-15 — Marketplace eligibility removed (owner request, ADR-018)
- Every product can be requested for Amazon FBA and Noon FBN: removed the flags, badges, catalogue filter, RFQ warnings and server checks, and reworded the related page text and FAQs.

### 2026-12-14 — Live email and Google sign-in
- Render sends email through Resend; a live password-reset email was delivered. Sign-up confirmation email not tested separately on the live site.
- Google sign-in moved to the owner's "BinShahid Nexus" Google Cloud project and published; live sign-in tested end to end.

### 2026-12-11 — T2.14 Customer accounts (owner request, ADR-017)
- Sign-up, email confirmation, login, Google sign-in, password reset, My account (details and requests), prices after login, RFQs linked to the customer, admin Customers screen.
- Google sign-in confirmed locally with real credentials (owner). Not verified: the admin Customers screen in a browser (needs an admin sign-in).
- Before going live: Resend (`EMAIL_PROVIDER=resend`) and Google credentials on Render. `.env.example` still needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### 2026-12-11 — Quick quote: quantity field removed (owner request)
- The home page quick quote now asks only for service and need.

### 2026-12-11 — Five product categories with photos (owner request)
- Home & Decoration, Toys & Kids, Beauty & Personal Care, Electronics & Tech, Kitchen & Appliances: defined in `packages/shared`, added by the API at startup if missing, shown with photos on the home page and catalogue even with no products yet. Photo sources: `docs/CREDITS.md`.
- Placeholder seed products moved into the new categories.

### 2026-12-11 — Amazon FBA and Noon FBN merged into Wholesale Products (owner request, ADR-016)
- Removed the two pages, menu items and home cards; old URLs redirect to the wholesale catalogue filter.
- Catalogue: eligibility filter and FAQs. RFQ: preparation options for FBA/FBN, plus eligibility checks in the browser and on the server; preparation shows in the admin RFQ and the team email.
- Private label removed from the whole site (owner request): pages, menu, footer, form options, FAQs and AI assistant; old URLs redirect to Contact.

### 2026-12-08 — Full test cycle: website + admin panel
- Results: `pnpm check` green; 81 API integration tests; 123 website E2E (375/768/1280, incl. axe); new admin E2E suite 66/66 (sign-in, all 14 screens, RFQ/enquiry detail, chat transcript, settings tabs, mobile menu, axe, no console errors); live site 56/57 first try (1 cold-start retry) + live admin, form guards (Turnstile, operator keys) and security headers OK.
- Fixed (admin): pages scrolled sideways on phones (AI chats, RFQ and enquiry detail) — grid columns now shrink (`minmax(0,…)`) so tables scroll inside their box; same hardening on content, settings, stories, media, security and detail rows. Scrollable tables are keyboard-focusable regions (axe `scrollable-region-focusable`). Admin uses a compact heading scale (the website's marketing scale made card titles 26–32 px). Missing dashboard text for Success stories (raw key showed) + test for dynamic nav/dashboard keys. Removed the stale "Phase 2 (T2.11)" dashboard intro.
- New: `pnpm test:e2e:admin` (`playwright.admin.config.ts`, `tests/e2e-admin/`), needs a local throwaway admin in `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` (see `.env.example`); signs in once per run because login is rate limited.

### 2026-12-07 — Backend live on Render
- Owner created the Render Blueprint (api, worker, Redis, Frankfurt). Added `api` CNAME on Vercel DNS → `binshahid-api.onrender.com`; `https://api.binshahidnexus.com/v1/health` is live, readiness shows mongo + redis OK.
- Live check: all public pages 200 (~0.6–1.5 s); catalogue now reads the API (empty — no products yet); admin `/v1/admin/*` returns 401 without a session.
- Next: create the first super admin from the Render Shell; add catalogue content.

### 2026-12-07 — Catalogue and RFQ pages stay up when the API is down
- Live site showed the 503 page on /wholesale-products once a market was chosen (API not yet on Render). Catalogue, /rfq and /rfq/submit now show a "catalogue is being updated" notice with a Contact link; other pages already fell back.
- Verified locally by stopping the API container: 200 with notice; real products return once the API is back.

### 2026-12-06 — Backend deployment (ADR-015: Vercel + Render + Atlas)
- Owner asked to put the backend live and connected Vercel and MongoDB Atlas. Followed ADR-015 (Vercel for web/admin, Render for API + worker + Key Value, Atlas, R2). A VPS checklist drafted earlier in the turn was withdrawn as it contradicted ADR-015.
- Pushed `feat/web-frontend` → `main` (owner approved): Render mock email/storage, design pass, self-hosted stack fixes. Vercel redeploys from `main`.
- Created Atlas project "BinShahid Nexus" + free cluster `binshahid` in Frankfurt (owner approved). MongoDB 8.0 on the free tier (ADR-010 locks 9.0; dedicated 9.0 tier before launch).
- Self-hosted alternative: Caddy waits for healthy apps; admin routes and OpenAPI hidden on the API domain; api/web/caddy images build and `caddy validate` passes.
- Waiting on the owner: Atlas database user + network access, Turnstile keys, Render Blueprint. Then Claude adds the `api` DNS record on Vercel and `TURNSTILE_SITE_KEY` to the website project, and verifies.

### 2026-12-02 — Design density pass (owner: "too much white space")
- Section rhythm 96 → 56/80 px (phone/desktop); inner-page heroes shorter; one 12 px card language; labels in sentence case (no tracked all-caps eyebrows).
- Home: 10 sections → 7 (≈6,100 → 3,800 px at 1440 wide, same content). Service cards overlap the navy hero; one compact 8-tile services grid replaces the supply-model cards + 9 tiles; one "Built for the UAE and KSA" band holds market choice, the three supply models, categories and key figures; numbered how-it-works steps; why-us beside the quick-quote form; duplicate closing CTA removed on Home.
- Service pages: included/not-included lists sit with the highlights (no duplicate "What's included" heading — list headings are now "Included" / "Not included"); hero side panel shows the steps instead of repeating the highlights; compact process steps and feature cards.
- About: key figures moved into the hero; duplicate label removed. Copy: services intro no longer mentions warehousing (3PL is coming soon).
- Checks: `pnpm check` green; E2E 123/123 incl. axe at 375/768/1280; Lighthouse mobile (production build) 100/100/100/100 on all 10 pages.

### 2026-12-01 — T1.31–T1.33 Client brand system, header/home, product page
- Owner supplied the brand and design guide, logo files and a product page sample (archived in `docs/source/` and `docs/brand/`; decisions in ADR-014). The functional scope in the guide is unchanged from 27 Nov.
- T1.31: supplied SVG logos (primary on light, reversed on navy) and favicons in web and admin; brand colours mapped onto the existing token names; Inter only (Plus Jakarta removed); guide type scale; buttons/inputs ≥ 44 px with 8 px radius, cards 12 px, teal focus outline, 1200 px content width; share images regenerated with the reversed logo.
- T1.32: one-line desktop header with a "Services" disclosure menu (keyboard: Enter, Escape returns focus); the duplicate header quote button removed; hero "Serving UAE and Saudi Arabia" with Get a Quote / Chat on WhatsApp; three service cards; navy footer.
- T1.33: product page per the sample's visitor view (stock-in-market and SKU tags, Front/Side/Pack/Carton gallery, price box with MOQ and three actions, full-width specifications). Logged-in view waits for T2.14.
- Fixes on the way: header overflow at 1024 px and 375 px (tightened between 1024–1279 px; flag-only market selector on phones); quantity label kept as plain "Quantity"; Lighthouse link-text on "Learn more" (hidden card title added to each link).
- Checks: `pnpm check` green; E2E 123/123 incl. axe at 375/768/1280 (new keyboard test for the Services menu); Lighthouse mobile on a production build: 100/100/100/100 on all 10 pages.
- Note: most of this work was committed as e25a9e7 outside this conversation's own commit step; the final home link-text fix and this log entry are in the follow-up commit.
- Still needed from the client (Q-12): product and team photos, founder bio/photo, company address, licence number.

### 2026-11-28 — Dev-only switch for admin 2FA
- Owner asked to sign in to the local admin without 2FA. New env `ADMIN_2FA_REQUIRED` (default `true`). The dev compose sets it to `false`; production compose pins `true`, and the API refuses to start in production with `false`. `requireAdmin` and the login/me responses (`admin.mustEnrolTotp`) use it, so the admin app unlocks its menu. Admins can still turn on 2FA under Security.
- The dev admin's 2FA (set up during Phase 0 browser testing; the owner never had the key) was cleared in the local dev DB at the owner's request.
- Admin sidebar note no longer lists "content" as a later-phase section.
- Tests: env test (prod refuses false), 2 auth integration tests. `pnpm check` green; integration 81/81.

### 2026-11-28 — Fix: service pages showed 404 when opened from a link
- Cause: client-side navigation loads page data from `/<page>.data` (React Router single fetch). The shared service-page loader looked up the page by `request.url` pathname, which still ended in `.data`, so all 7 service pages fell through to 404. Direct loads (and every E2E test, which used `goto`) worked. Fixed in `routes/service.tsx`; new E2E test clicks into a service page from Home.
- Dev stack: the web and admin containers ran through `pnpm exec`, whose pnpm 12 pre-run dependency check looks in a different store than `deps` installs to; on an SSR reload it made the container exit, and nothing restarted it. They now run the binaries directly, and api/worker/web/admin have `restart: unless-stopped` (dev compose only).
- `pnpm check` green; E2E 123/123.

### 2026-11-28 — T1.29 / T1.30 Competitor-review additions (A1–A8)
- Reviewed 6 related sites (FBA prep, Amazon/Noon agency, China sourcing and freight, a B2B marketplace): `docs/reviews/COMPETITOR-REVIEW-2026-11-28.md`. The owner approved the in-scope items A1–A8; out-of-scope ideas are now Q-22 to Q-27.
- Built: FAQPage JSON-LD on service pages (A1); home quick quote → Contact enquiry pre-filled via `?service=&need=&qty=`, plain GET form (A2); supply-model comparison on the catalogue, a table on wide screens and cards on phones (A3); China shipping-mode guide with admin-entered indicative transit times, empty = "Confirmed in your quotation" (A4); "What's included / not included" per service, CMS-editable with default wording, no guarantees (A5); key figures from site settings (≤ 4, empty = the neutral built-in facts, also on About) (A6); category grid on Home once a market is chosen (A7); product compliance guide (SABER / SFDA / ECAS) with a fixed disclaimer (A8).
- Schemas: `serviceContentSchema.included/notIncluded/shippingTransit` (optional), `siteSettingsSchema.keyFigures`; public settings expose keyFigures. Admin: list and transit fields in the content editor, key-figures editor in site settings.
- Tests: schema unit tests, settings integration test, 4 new E2E tests at 3 widths. `pnpm check` green; integration 79/79; E2E 120/120 (incl. axe). Checked in the browser at 1280 and 375. The admin editors weren't checked in the browser (dev password not available to Claude).
- Fix found on the way: the web dev server keeps `en.json` in memory, so a restart is needed after adding translation keys; lists read from translations are now guarded so a missing key can't break server rendering.

### 2026-11-28 — T1.21 Phase 1 review
- Report: `docs/reviews/PHASE-1-REVIEW.md`. Ran `pnpm check` (shared 15, web 18, admin 3, api 42), integration 78/78, E2E 108/108, `pnpm audit --prod` (clean); `security-auditor` and `qa-tester` agents; compliance from T1.17.
- Fixed from the audit (3 medium): chat Turnstile now runs whenever a new session is created (a made-up session token no longer skips it); production refuses to start without `TURNSTILE_SECRET_KEY` and the Cloudflare call times out after 5 s and fails closed; `POST /v1/public/leads` requires Turnstile and the chat lead form shows the widget. Also: multipart bodies re-checked for `$` keys; service-content HTML sanitised like pages. New test in `chat.int.test.ts`.
- Fixed from QA: meta descriptions on the 4 legal pages; absolute canonicals on the RFQ/enquiry noindex pages.
- New task T1.28 for the low audit items (transcript retention, self-hosted Mongo auth, Caddy depends_on, admin routes on the API domain, `validate()` on content/settings routes, Turnstile before upload buffering). Security checklist ticked with evidence; AI-02 traceability corrected to ◐.
- Verdict: Phase 1 feature-complete; closes when T1.13 passes; no staging server yet. Dev data: QA enquiry SR-AE-2026-000001 left in place.

### 2026-11-28 — T1.18 Responsive & accessibility QA
- Tooling: `@axe-core/playwright` 4.14.0 and `lighthouse` 13.6.0 (root dev deps, pinned). `tests/e2e/a11y.spec.ts` runs axe (WCAG 2.2 A/AA) on 15 public pages + open mobile menu + chat panel at 375/768/1280; serious/critical fail. `pnpm lighthouse` (`scripts/lighthouse.ts`, Playwright Chromium over CDP) audits 10 pages on mobile and writes HTML reports to `lighthouse-reports/` (git-ignored).
- Fixes from axe: gold "Nexus" in the light logo and the small step numbers now saffron-700; WhatsApp green darkened to #15803d (white text 5:1); logo link no longer has an aria-label that hides its visible text; in-text links underlined; hero/CTA glows painted as gradients inside the box (the old blurred boxes overlapped the next section); `scroll-padding-top` so anchors/focus land below the sticky header.
- Fixes from Lighthouse: hero text slides in without fading (it was the LCP element; LCP 3.8 s → ~0.8 s); zod runs jitless in browsers (`packages/shared/src/schemas/zod-setup.ts`) so it no longer trips the CSP's no-eval rule (also applies to the admin); removed obsolete `interest-cohort` from Permissions-Policy (web + Caddy); analytics no longer reads cookies on every load.
- Result (production build, mobile): performance 92–100, accessibility 100, best practices 100, SEO 100 on all 10 pages. axe: 48/48. `pnpm check` green; E2E 108/108 (60 + 48 a11y); integration 77/77.

### 2026-11-27 — T1.17 Compliance pass
- `compliance-reviewer` agent + rendered-HTML scan of 19 public URLs; report in `docs/reviews/T1.17-COMPLIANCE-REVIEW.md`. Main issue: 3PL still presented as live in 9 places (home, About, footer, contact meta, chat topic, AI prompt, FAQ seed, eval fixture) → all now say coming soon. China copy no longer hints at door-to-door; the "address" destination shows only with `offersDoorToDoor`, and the API now rejects it (and drops `insuranceRequested`) while those flags are off. AI no longer invites visitors to register (Phase 2). Customer-only price labels say "indicative".
- Dev DB aligned (About capability, China highlight, old 3PL FAQs → draft + new coming-soon FAQ).
- Tests: new submissions test for the C-06 server check; `pnpm check` green; E2E 60/60 (form tests now wait for hydration before typing — fixes the occasional "field required" flake).

### 2026-11-27 — T1.19 Security baseline (website CSP + headers)
- Done: custom `apps/web/app/entry.server.tsx` (React Router's Node entry + per-request nonce passed to `<ServerRouter nonce>` and React); `lib/csp.server.ts` builds the CSP: scripts only with the nonce + `strict-dynamic` (no unsafe-inline/eval), images/connect limited to self + API + GA4, frames limited to YouTube-nocookie, Vimeo and Turnstile, `object-src 'none'`, `frame-ancestors 'self'`, `upgrade-insecure-requests` when the site is on https. Plus X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP. Enforced in production; report-only in dev (Vite's dev scripts aren't nonced). Caddy Permissions-Policy aligned.
- Already in place from Phase 0/1 (verified, not rebuilt): HTTPS + HSTS via Caddy, secure/httpOnly/SameSite cookies, admin 2FA (required for super_admin/accounts), login rate limit + lockout, legal pages as CMS drafts.
- Tests: `tests/csp.test.ts` (4). Production build run on :3101 against the dev API: all executable scripts nonced, no CSP violations, hydration works, GA4 loads after consent via strict-dynamic, Vimeo story video plays (temporary test data removed). `pnpm audit --prod`: no known vulnerabilities. `pnpm check` green; E2E 60/60.

### 2026-11-27 — T1.16 Analytics (GA4, consent-aware)
- Done: `apps/web/app/lib/analytics.ts` — GA4 loads only after "Accept analytics" and when a valid `G-` ID is set in admin settings; Consent Mode v2 with ad signals denied and Google signals off; manual `page_view` per route (deduplicated); withdrawing consent sends `denied` and deletes `_ga*` cookies. Events without personal data: `generate_lead` (enquiry forms, RFQ, chat lead, chat form), `rfq_add_product`, `contact_whatsapp` (any wa.me link), `chat_open`, `chat_message`. GA4 ID validated in the shared settings schema and exposed in public settings. Details in `docs/INTEGRATIONS.md`.
- Tests: `analytics.test.ts` (3: no ID → nothing loads; loads once with ads denied, page views deduplicated; withdrawal stops events and clears cookies); settings integration test for the GA4 ID. `pnpm check` green; E2E 60/60.
- Browser (temporary `G-TEST1234` in dev, removed afterwards): nothing before consent; after accepting, gtag + consent defaults + one page view per page incl. client-side navigation; "Essential only" sends denied and leaves no `_ga` cookies.

### 2026-11-27 — T1.15 SEO
- Done: share images (1200×630 JPEG, ~50 KB) for home, catalogue, About, Contact, stories and every service, plus a 512 px logo, generated by `pnpm og:generate` (`scripts/generate-og-images.ts`, Playwright Chromium; re-run when the brand arrives, Q-12). `pageMeta` now adds og:image (+ size/alt), og:locale, Twitter title/description/image, BreadcrumbList JSON-LD on inner pages, Organization logo + `sameAs` from the admin social links. Product pages get their own meta description.
- Staging protection: `SITE_INDEXABLE` (web, default false; `.env.example`, dev compose, DEPLOY.md, T5.02). When false, robots.txt disallows everything and every page has `noindex, nofollow`.
- Content: meta titles ≤ 70 and descriptions 50–160 characters (5 shortened, catalogue description no longer mentions prices); CMS schema limits tightened to match (admin hints updated; 3 stored dev descriptions shortened).
- Tests: `apps/web/tests/seo.test.ts` (5: tags, noindex rules, Organization + breadcrumbs, every share image exists, meta lengths). `pnpm check` green; E2E 60/60. The mobile-menu E2E test now waits for hydration (it failed when the dev server was cold); the forms rate limit (10 per 10 min) tripped on back-to-back E2E runs — expected, cleared in dev Redis.
- Dev DB: product descriptions renamed to BinShahid Nexus (missed in the earlier rename).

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
