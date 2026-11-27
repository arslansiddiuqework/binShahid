# 08 — Security, Privacy & Quality Checklist (PDF §13)

Run at the end of every phase (`/phase-review`). Tick only with evidence (test name, screenshot, or command output).

## Authentication & access
- [ ] Admin login: strong password policy, rate-limited, lockout, optional TOTP 2FA (required for super_admin & accounts)
- [ ] Customer login (if Q-04 enabled): email verification, password reset, rate-limited
- [ ] Every `/v1/admin/*` route has `requireRole(...)`; every `/v1/portal/*` query filters by session `customerId`
- [ ] Serialisers remove admin-only fields (internalNotes, stockQty, cost lines) from public and portal responses
- [ ] CSRF protection on all cookie-authenticated state-changing routes
- [ ] NoSQL injection: only zod-parsed input reaches queries; Mongoose `sanitizeFilter` + `rejectOperatorKeys` middleware on; sort/filter allow-lists
- [ ] Cross-customer access tests pass (API + pages)
- [ ] Admin-only fields (internalNotes, stockQty, cost lines) hidden via field-level access
- [ ] Ledger entries: no update/delete for any role

## Transport & headers
- [ ] HTTPS only, HSTS, secure + httpOnly + SameSite cookies
- [x] CSP, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy — website: per-request nonce CSP with `strict-dynamic` (`apps/web/app/entry.server.tsx`, `lib/csp.server.ts`, `tests/csp.test.ts`; enforced in production, report-only in dev; checked on a production build: no violations, GA4 and Vimeo work); admin: CSP in Caddyfile; API: helmet

## Input & abuse
- [ ] zod validation on every API route and form (server-side)
- [ ] Turnstile on public forms and first chat message
- [ ] Rate limits: forms, chat, login, webhook
- [ ] Upload limits: type allow-list, size ≤ 10 MB, stored private, served via signed URLs
- [ ] No secrets in client bundles; `.env*` git-ignored

## Payments
- [ ] No card data in DOM, logs, DB (hosted page only)
- [ ] Webhook signature verification + idempotency + amount check
- [ ] Payment/ledger changes audit-logged

## Privacy (UAE PDPL / KSA PDPL — confirm specifics with legal, Q-09)
- [ ] Privacy policy, cookie policy, consent checkbox on forms
- [x] Analytics only after cookie consent — `lib/analytics.ts` + `tests/analytics.test.ts` (T1.16)
- [ ] PII minimised in logs; chat transcripts retention policy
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
- [ ] Dependency audit (`pnpm audit`) clean of high/critical

## Quality gates
- [ ] `pnpm check` (typecheck + lint + unit) green
- [ ] Playwright E2E for the phase's main flow green
- [ ] AI eval release gate green (Phase 1 & 4)
- [x] Lighthouse mobile ≥ 90 (performance, accessibility, SEO) — `pnpm lighthouse` on a production build: 92–100 performance, 100 accessibility/best practices/SEO on 10 pages (28 Nov 2026); axe WCAG 2.2 AA E2E on 16 pages × 3 widths
- [ ] Content lint (no GCC / guarantees / placeholders in prod)
