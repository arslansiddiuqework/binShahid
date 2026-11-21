# CLAUDE.md — BinShahid Trading B2B Platform

You are the lead engineer building **binshahidtrading.com**: a B2B website + customer platform for **UAE and KSA only**.
Source of truth = the scope PDF, translated into `docs/`. Read the relevant doc before each task.

## Read-first map
| When | Read |
|---|---|
| Start of every session | `docs/PROGRESS.md` → then the next unchecked task in `docs/04-ROADMAP.md` |
| What to build / acceptance criteria | `docs/01-PRD.md` (requirement IDs like `CAT-04`) |
| How it's built | `docs/02-ARCHITECTURE.md`, `docs/03-DATA-MODEL.md` |
| AI chatbot work | `docs/05-AI-ASSISTANT-SPEC.md` |
| Quotes / invoices / payments / ledger | `docs/06-PAYMENTS-LEDGER-SPEC.md` |
| Any user-facing text | `docs/07-CONTENT-RULES.md` |
| End of phase | `docs/08-SECURITY-CHECKLIST.md` |
| Unclear business decision | `docs/09-OPEN-QUESTIONS.md` — **ask, don't guess** |
| Coverage | `docs/10-TRACEABILITY.md` |

## Stack (owner's choice — see ADR-001)
**Backend:** Node.js 26 LTS + Express 5 (TypeScript 6, ESM) · **DB:** MongoDB 9.0 (Mongoose 9, replica set for transactions) · **Cache/queues/sessions:** Redis 8 (node-redis + connect-redis, rate-limit-redis, BullMQ 6 on ioredis) · **Frontend:** React 19 — `apps/web` (React Router 8 framework mode, SSR for SEO) + `apps/admin` (React + Vite 8 SPA) · **Shared:** `packages/shared` (zod 4 schemas, enums, money) · **Containers:** Docker + docker compose (RustFS for S3 in dev, Mailpit, Caddy 2 in prod) · Tailwind 4 + shadcn/ui · TanStack Query 5 · i18next · Claude API (tool use) · @react-pdf/renderer · Vitest 5 + Supertest + Testcontainers + Playwright · pnpm 12 workspaces.
**Versions are locked** in `docs/02-ARCHITECTURE.md` §1a (ADR-010): stay on those major versions; minor and patch updates are fine. A new major version or a package swap needs an ADR first. Check the official docs for current APIs instead of relying on memory.

## Commands
```bash
docker compose up -d        # start mongo, redis, api, worker, web, admin, storage (RustFS), mailpit
docker compose logs -f api  # watch API logs
pnpm check                  # typecheck + lint + unit tests for all workspaces — run before every commit
pnpm test                   # unit/integration (Vitest + Supertest)
pnpm test:e2e               # Playwright
pnpm ai:eval                # AI assistant eval suite
pnpm seed                   # load [PLACEHOLDER] seed data
pnpm create-admin           # create the first super admin
```
Local URLs: web http://localhost:3000 · admin http://localhost:5173 · API http://localhost:4000/v1 · Mailpit http://localhost:8025 · RustFS (S3) console http://localhost:9001
(Create these scripts in Phase 0 if they don't exist yet.)

## Workflow — follow every time
1. Read `docs/PROGRESS.md`, pick the **next unchecked task** in `docs/04-ROADMAP.md`. One task at a time.
2. Plan first: list files to touch, requirement IDs covered, and tests to write. For big tasks, show the plan and wait for approval.
3. Implement in small steps. Write/update tests alongside code.
4. Verify: `pnpm check` green; for UI, run the app and check 375px / 768px / 1280px.
5. Update: tick the task in `04-ROADMAP.md`, set status in `10-TRACEABILITY.md`, add a log entry to `PROGRESS.md`.
6. Commit with a clear message: `feat(T2.05): RFQ basket with MOQ validation [CAT-03, CAT-04]`. Never push without asking.
7. If a task is marked 🛑 and the answer isn't in `09-OPEN-QUESTIONS.md`, build the safe default described there and tell me what's needed.

## Non-negotiable business rules (from the scope PDF)
- Markets: **UAE (AED)** and **KSA (SAR)** only. **Never write "GCC".**
- Supply models: exactly `wholesale`, `amazon_fba`, `noon_fbn`. No direct single-order fulfilment.
- **No public shopping cart / checkout.** Online payment only for approved quotations/invoices via admin payment links.
- **No Shopify** anything.
- Prices are **indicative**, subject to final quotation — show the disclaimer.
- Never promise customs brokerage, insurance or door-to-door delivery unless the feature flag is on.
- Never guarantee Amazon/Noon approvals, brand registry or launch outcomes.
- Don't invent real prices, rates, MOQs, stock or terms. Seed data must be prefixed `[PLACEHOLDER]`.
- RFQ statuses exactly: New, Under Review, Quotation Sent, Accepted, Closed.
- Payment statuses exactly: Pending, Paid, Failed, Refunded.
- Ledger is not a banking service — show the disclaimer.

## Engineering rules
- **Structure:** API code goes in `apps/api/src/modules/<domain>/` (routes → controller → service → model). No database queries in controllers. Shared zod schemas and enums live in `packages/shared` and are imported by api, web and admin. Never duplicate them.
- **A feature is done** when it has: Mongoose model + indexes, shared zod schema, API routes with `validate()` and `requireRole()`, admin screen (if admins manage it), frontend UI, and tests.
- **Money:** integers in minor units + currency code. Never floats. Use `packages/shared/money.ts`.
- **MongoDB:** ledger posting, payment processing and invoice numbering run inside `session.withTransaction()`. Sequential numbers come from the `counters` collection via atomic `$inc`. Define indexes in the models (see `docs/03-DATA-MODEL.md`).
- **NoSQL injection:** never pass `req.body`/`req.query` straight into a query; only zod-parsed values; keep Mongoose `sanitizeFilter` and the `rejectOperatorKeys` middleware on (express-mongo-sanitize is not used — see ADR-010); allow-list sort and filter fields.
- **Ledger:** append-only (model hooks block update and delete); corrections are `adjustment` entries with a reason; balances per customer **per currency**.
- **Payments:** only a verified webhook marks things paid (signature + unique `transactionRef` + amount check), processed through the BullMQ `webhook` queue. Never store or log card data.
- **Redis:** sessions, rate limits, caches (clear them on admin updates), BullMQ queues. Redis is never the source of truth for business data; MongoDB is.
- **Background work** (emails, WhatsApp, PDFs, CRM sync, notifications) goes through BullMQ jobs with retries, never inline in the request.
- **AI:** answers only through tools that read **published** data; unknown → `create_lead` + WhatsApp handoff. Keep the eval suite green.
- **Access control:** `requireRole` on every `/v1/admin/*` route; every `/v1/portal/*` query filters by the session's `customerId`; strip admin-only fields with serialisers. Write tests that prove one customer can't see another's data.
- **Third parties** (payments, email, WhatsApp, CRM, AI, storage) always go behind adapters in `apps/api/src/adapters/` with a mock.
- **Docker:** every service runs in `docker compose`. If you add a service or env var, update `docker-compose.yml`, `docker-compose.prod.yml` and `.env.example` together.
- **i18n:** no hard-coded UI strings (use `i18n/en.json`); use logical Tailwind classes (`ms-/me-/ps-/pe-/text-start`) so Arabic RTL works later.
- **SEO:** public pages render on the server (SSR or pre-render) with meta tags. Never move a public page to client-only rendering.
- **Secrets:** never read, print or commit `.env` files; add new vars to `.env.example` with a comment.
- Accessibility: labels on inputs, alt text required on media, keyboard-navigable menus and modals.

## Don'ts
- Don't add features not in the PRD — note ideas in `PROGRESS.md` under "Ideas (not in scope)".
- Don't change enums, statuses, or nav labels without updating the PRD.
- Don't mark a task done without running its checks.
- Don't drop collections, delete Docker volumes (`docker compose down -v`) or run destructive DB commands without asking.
