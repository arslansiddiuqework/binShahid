# Phase 0 review — Foundation & setup

Date: 22 Nov 2026 · Branch: `feat/web-frontend` · Reviewer: Claude Code (`/phase-review 0`)

## Summary
The foundation is in place and tested: monorepo, shared package, API foundation, Redis/queues, adapters, settings + media, admin auth with required 2FA for privileged roles, admin app shell, i18n, seed scripts, CI, Docker dev and production definitions. **Two items remain open: the dev Docker image build (T0.11) and the production image build (T0.15)**, both blocked on running pnpm 12's native binary inside `node:26-slim` and a very slow connection to npm/Docker Hub. Everything else in Phase 0 is done and verified.

## Tasks
| Task | Status | Evidence |
|---|---|---|
| T0.01 Monorepo | ✅ | `pnpm build` builds web, api, admin; `/v1/health` returns ok |
| T0.02 Tailwind + tokens | ✅ | Shared `packages/shared/src/styles/theme.css`; admin + web render with tokens |
| T0.03 Testing & CI | ✅ | `pnpm check` (55 unit), `pnpm test:integration` (31, Testcontainers), `pnpm test:e2e` (48 at 375/768/1280), `.github/workflows/ci.yml` |
| T0.04 Settings + media | ✅ | Integration tests (defaults, cache invalidation, per-key roles, public subset, uploads); admin settings screens checked in the browser |
| T0.05 Auth & RBAC | ✅ | `auth.int.test.ts`, `rbac.test.ts` (every role); browser sign-in, enrolment and 2FA setup |
| T0.06 i18n | ✅ | Web + admin `en.json`, key-coverage tests, logical (RTL-safe) classes only, `<html dir>` sync |
| T0.07 Adapters | ✅ | `adapters.test.ts`; `docs/INTEGRATIONS.md` |
| T0.08 Content lint | ✅ | `apps/web/tests/content-lint.test.ts`, admin i18n test |
| T0.09 Seed + create-admin | ✅ | Run against MongoDB 9.0 replica set; refuses production |
| T0.10 Env + README + staging | ✅ | `config/env.ts` + tests, README, `docs/DEPLOY.md` |
| T0.11 Docker dev | ⚠️ partial | Mongo (rs0 auto-init), Redis, RustFS, Mailpit run in compose and served the admin test; the shared dev image (api/worker/web/admin containers) failed to build — see open issues |
| T0.12 API foundation | ✅ | `health.test.ts` (headers, CORS, operator keys, malformed JSON, OpenAPI) |
| T0.13 Redis foundation | ✅ | `redis-jobs.int.test.ts` (cache, BullMQ processing + retry), rate-limit tests |
| T0.14 Admin shell | ✅ | Browser: login, role-based menu, settings, admins table, 2FA |
| T0.15 Production Docker | ⚠️ partial | Dockerfiles (multi-stage, non-root), Caddyfile, `docker-compose.prod.yml` validated with `docker compose config`; images not yet built |

## Security checklist (docs/08) — Phase 0 scope
| Item | Status | Evidence / note |
|---|---|---|
| Admin login: password policy, rate limit, lockout, 2FA required for super_admin & accounts | ✅ | 12+ char policy (`adminPasswordSchema`), 5 failed/IP and 10 failed/account per 15 min, `totp_enrollment_required` enforcement + tests |
| `requireRole` on every `/v1/admin/*` route | ✅ | All admin routers; auth routes behind `requireAdmin`; role matrix test |
| Serialisers strip secrets | ✅ | `applyJson` hides hashes/TOTP fields; tests assert no `passwordHash`/`totpSecret` in responses |
| CSRF on cookie-authenticated writes | ✅ | csrf-sync; tests for missing token |
| NoSQL injection guards | ✅ | `sanitizeFilter` + `strictQuery`, `rejectOperatorKeys` (body/params/query), zod-only input, allow-listed sort |
| Secure + httpOnly + SameSite cookies, HSTS | ✅ | Cookie flags tested; `secure` in production; HSTS via helmet + Caddy |
| CSP / frame-ancestors / Referrer / Permissions | ⚠️ | Admin: full CSP in Caddyfile. **Public website CSP still to add** (needs React Router nonces) → T1.19 |
| zod validation on routes | ✅ | `validate()` everywhere input is read |
| Rate limits (forms, chat, login, webhook) | ✅ presets | Login active; forms/chat/webhook presets ready for their Phase 1/3 routes |
| Upload limits (type by bytes, ≤10 MB, private, signed URLs) | ✅ | `file-signature.ts`, multer limit, signed URLs; tests |
| No secrets in bundles / git | ✅ | `.env*` git-ignored; public config whitelists fields; Claude can't read `.env` |
| Containers non-root, multi-stage | ✅ (defined) | Dockerfiles use `USER node`; build pending |
| Only Caddy published in prod; internal network | ✅ (defined) | `docker-compose.prod.yml` exposes only 80/443 |
| Redis password / internal only | ✅ | Self-hosted Redis refuses to start without `REDIS_PASSWORD`; managed Redis recommended |
| MongoDB auth + least-privilege user | ⚠️ | Atlas is the default (Q-11). **Self-hosted MongoDB profile has no auth yet** — add keyfile + app user before using `--profile selfhost` |
| Healthchecks + restart policy | ✅ | All services; the worker uses a heartbeat file |
| Dependency audit | ✅ | `pnpm audit --prod`: no known vulnerabilities. Dev-only: 2 moderate (`minimatch` via Testcontainers) |
| Payments, privacy, backups, monitoring, Lighthouse, AI evals | n/a | Later phases (T1.x, T3.x, T5.x) |

## Open issues
**Must fix before Phase 0 is closed**
1. **Dev and production images don't build yet.** In the first build, `pnpm` (v12 ships as a native binary) exited with 139 (segmentation fault) inside `node:26-slim` on this Apple Silicon Docker VM. A repro is running; downloads from npm are very slow on this connection. Options if it's confirmed: pin the official pnpm standalone binary for linux-arm64/x64, use a Debian-based image with a different libc build, or build in CI (GitHub runners, x64) where the issue may not occur.

**Before production**
2. Public website CSP with nonces (T1.19).
3. Self-hosted MongoDB auth (only if the client chooses self-hosting, Q-11).
4. ~~Worker healthcheck~~ — done: heartbeat file + `docker/worker-healthcheck.mjs`.

## Client questions still blocking later phases
Q-01/Q-02 (payments), Q-04 (customer portal), Q-05 (contact + WhatsApp), Q-12 (brand), Q-15 (optional services).

## Verdict
Phase 0 is **ready except the Docker image builds**. The application code, tests and admin foundation are complete; the remaining work is infrastructure packaging.
