# 08 — Security, Privacy & Quality Checklist (PDF §13)

Run at the end of every phase (`/phase-review`). Tick only with evidence (test name, screenshot, or command output).

## Authentication & access
- [x] Admin login: strong password policy, rate-limited, lockout, optional TOTP 2FA (required for super_admin & accounts) — argon2id, 5/IP + 10/account per 15 min, TOTP replay-proof; `auth.int.test.ts`. `ADMIN_2FA_REQUIRED=false` relaxes 2FA in local dev only; production refuses to start with it (`env.test.ts`)
- [x] Customer login: email verification, password reset, rate-limited — `customers.int.test.ts` (ADR-017)
- [ ] Every `/v1/admin/*` route has `requireRole(...)`; every `/v1/portal/*` query filters by session `customerId` — admin part ✅ (`rbac.test.ts`, Phase 1 audit); portal arrives with Q-04
- [ ] Serialisers remove admin-only fields (internalNotes, stockQty, cost lines) from public and portal responses
- [x] CSRF protection on all cookie-authenticated state-changing routes — csrf-sync on admin writes; `auth.int.test.ts`
- [x] NoSQL injection: only zod-parsed input reaches queries; Mongoose `sanitizeFilter` + `rejectOperatorKeys` middleware on; sort/filter allow-lists — multipart bodies re-checked after parsing (Phase 1 review); `health.test.ts`
- [ ] Cross-customer access tests pass (API + pages)
- [ ] Admin-only fields (internalNotes, stockQty, cost lines) hidden via field-level access
- [ ] Ledger entries: no update/delete for any role

## Transport & headers
- [x] HTTPS only, HSTS, secure + httpOnly + SameSite cookies — Caddy auto-HTTPS + HSTS, helmet HSTS on the API, cookie flags tested (`auth.int.test.ts`)
- [x] CSP, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy — website: per-request nonce CSP with `strict-dynamic` (`apps/web/app/entry.server.tsx`, `lib/csp.server.ts`, `tests/csp.test.ts`; enforced in production, report-only in dev; checked on a production build: no violations, GA4 and Vimeo work); admin: CSP in Caddyfile; API: helmet

## Input & abuse
- [ ] zod validation on every API route and form (server-side)
- [x] Turnstile on public forms, chat-form leads and every new chat session; required in production (API won't start without the secret) — `chat.int.test.ts` (Phase 1 review)
- [ ] Rate limits: forms, chat, login, webhook — forms/chat/login ✅ (Redis, `rate-limit.ts`); webhook with Phase 3
- [x] Upload limits: type allow-list, size ≤ 10 MB, stored private, served via signed URLs — `file-signature.ts`, `submissions.int.test.ts`, `settings-media.int.test.ts`
- [x] No secrets in client bundles; `.env*` git-ignored — public config whitelists fields (Phase 1 audit)

## Payments
- [ ] No card data in DOM, logs, DB (hosted page only)
- [ ] Webhook signature verification + idempotency + amount check
- [ ] Payment/ledger changes audit-logged

## Privacy (UAE PDPL / KSA PDPL — confirm specifics with legal, Q-09)
- [ ] Privacy policy, cookie policy, consent checkbox on forms
- [x] Analytics only after cookie consent — `lib/analytics.ts` + `tests/analytics.test.ts` (T1.16)
- [ ] PII minimised in logs; chat transcripts retention policy — logs redact auth/cookies and lead tool logs are minimised ✅; transcript retention → T1.28 (Q-09)
- [ ] Data export/delete process for a customer on request

## Infrastructure (Docker, MongoDB, Redis)
- [ ] MongoDB: auth enabled, dedicated least-privilege app user, not exposed to the internet (Atlas IP allow-list or internal Docker network)
- [ ] Redis: password/ACL, internal network only, AOF persistence on
- [ ] Containers run as non-root; images built multi-stage; no secrets in images or git
- [ ] Only Caddy (80/443) published in production; api/web/admin/mongo/redis on the internal network
- [ ] Healthchecks and `restart: unless-stopped` on all services

## Ops
- [ ] Daily MongoDB backups (Atlas continuous backup or `mongodump` cron to off-site storage); media bucket versioning; **restore tested**
- [ ] Error monitoring (Sentry) with PII scrubbing
- [ ] Uptime monitoring
- [x] Dependency audit (`pnpm audit`) clean of high/critical — `pnpm audit --prod`: no known vulnerabilities (28 Nov 2026)

## Quality gates
- [x] `pnpm check` (typecheck + lint + unit) green — Phase 1 review, 28 Nov 2026
- [x] Playwright E2E for the phase's main flow green — Phase 1: 108/108 at 375/768/1280 (28 Nov 2026)
- [ ] AI eval release gate green (Phase 1 & 4) — Phase 1 blocked on the owner's API key (T1.13)
- [x] Lighthouse mobile ≥ 90 (performance, accessibility, SEO) — `pnpm lighthouse` on a production build: 92–100 performance, 100 accessibility/best practices/SEO on 10 pages (28 Nov 2026); axe WCAG 2.2 AA E2E on 16 pages × 3 widths
- [ ] Content lint (no GCC / guarantees / placeholders in prod) — GCC/guarantees ✅ (`content-lint.test.ts`, T1.17); placeholders are replaced in T5.01
