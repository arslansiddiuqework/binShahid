# 02 — Architecture & Tech Stack

> **Stack chosen by the project owner:** Node.js + Express (backend), React (frontend), MongoDB (database), Redis, Docker.
> Everything else in this file supports that choice. Record any change in `DECISIONS.md` first.
> Claude Code: install the **latest stable** versions and check official docs for current APIs. Don't rely on memory for syntax that changes between versions.

## 1. Stack

| Concern | Choice | Why |
|---|---|---|
| Language | **TypeScript** (strict) everywhere | Type safety for money and ledger logic; types shared by frontend and backend |
| Repo layout | **pnpm workspaces monorepo** | One repo: `apps/api`, `apps/web`, `apps/admin`, `packages/shared` |
| Backend | **Node.js (LTS) + Express 5** | Owner's choice. Layered: routes → controllers → services → models |
| Database | **MongoDB** (latest stable major) via **Mongoose** | Owner's choice. Runs as a **replica set** (also in dev) so multi-document **transactions** work for ledger and payments |
| Cache / queues / sessions | **Redis** | Session store, rate limiting, caching, BullMQ job queues, AI budget counters |
| Background jobs | **BullMQ** (on Redis), separate `worker` process | Emails, WhatsApp, PDF generation, payment webhook processing, notifications |
| Public website + customer portal | **React** using **React Router in framework mode** (SSR + pre-rendering) | A plain React SPA ranks poorly on Google. SSR keeps it React while meeting the SEO requirement (TECH-01) |
| Admin dashboard | **React + Vite** SPA | Internal tool, no SEO needed; fast to build |
| UI | **Tailwind CSS + shadcn/ui**, TanStack Query, TanStack Table, react-hook-form | Consistent, responsive, accessible; logical CSS classes keep RTL working |
| Validation | **zod**, schemas kept in `packages/shared` | Same schema validates forms (frontend) and requests (backend) |
| Rich text (CMS) | **TipTap** editor in admin; sanitised HTML stored | Admin edits pages, services and FAQs (TECH-03) |
| i18n | **i18next / react-i18next** (`en` now, `ar` later, RTL ready) | PAGE-05 |
| Auth | Own implementation: **argon2** password hashing, **express-session + connect-redis** httpOnly cookies, CSRF protection, **TOTP 2FA** for admins | Separate session cookies for admins and customers |
| AI assistant | **Anthropic Claude API** (TypeScript SDK) with **tool use**; model, budget and on/off in the `ai-settings` admin setting (default `claude-opus-5-5`, low effort) | Answers come only from database tools (AI-06) |
| Payments | **Provider adapter** (`PaymentProvider`) + `MockProvider`; live provider chosen after Q-02 | PAY-09 |
| Email | `EmailProvider` adapter with two implementations: **SMTP (nodemailer)** → **Mailpit** in dev, **Resend** in staging/production | Notifications and receipts |
| WhatsApp | P1: `wa.me` click-to-chat. P4: WhatsApp Business Cloud API adapter | ADM-04, AI-09 |
| PDFs | **@react-pdf/renderer** (runs in the worker) | Quotations, invoices, receipts, statements |
| File storage | S3-compatible: **RustFS** container in dev (MinIO no longer publishes Docker images), Cloudflare R2 / AWS S3 in production | Product images and enquiry uploads |
| Spam protection | **Cloudflare Turnstile** + Redis rate limiting | Forms and chat |
| Logging / monitoring | **pino** logs, Sentry | |
| API docs | OpenAPI generated from zod schemas | Keeps frontend and backend in sync |
| Testing | **Vitest** + **Supertest** (API against real MongoDB replica set + Redis started by **Testcontainers**), **Playwright** (E2E against the docker compose stack) | Test locations: see §3a |
| CI | **GitHub Actions** (assumes the repo is hosted on GitHub): `pnpm check` on every push/PR, E2E + AI evals on main | T0.03 |
| Containers | **Docker** + **docker compose** for dev and production; multi-stage Dockerfiles | One command starts everything |
| Reverse proxy / TLS | **Caddy 2** (automatic HTTPS) | SEC-03 |
| Hosting | A VPS with Docker (e.g. Hetzner, DigitalOcean, AWS Lightsail). Use **MongoDB Atlas** and managed Redis in production, or run them in containers with backups | Q-11 |

## 1a. Version lock (finalised 21 Nov 2026 — ADR-010)

Versions were checked against npm, Docker Hub and endoflife.date on 21 Nov 2026. In `package.json`, pin each one with a caret on the major line shown (e.g. `"express": "^5.3.0"`) and commit `pnpm-lock.yaml`. **Moving to a new major version needs an ADR.** Patch and minor updates are fine at any time if `pnpm check` stays green.

**Runtime & tooling**

| Item | Version | Notes |
|---|---|---|
| Node.js | **26.x LTS** (`.nvmrc` = `26`, `engines.node` = `>=26`) | Active LTS, supported until Apr 2029. Docker base image `node:26-slim` (Debian, not Alpine, so the native modules argon2 and @react-pdf/renderer work) |
| pnpm | **12.x** (`"packageManager": "pnpm@12.21.0"`) | Node 25+ no longer ships corepack, so Dockerfiles run `npm i -g pnpm@12`. Install scripts are blocked by default: allow them per package under `allowBuilds:` in `pnpm-workspace.yaml` (`esbuild` now; add `argon2` in T0.05) |
| TypeScript | **6.0.x** (strict) | Not TS 7 yet, because typescript-eslint 8 supports only TypeScript `<6.1`. Revisit with an ADR when it supports 7 |
| Modules | ESM everywhere (`"type": "module"`, `module`/`moduleResolution: nodenext` in api and shared, `bundler` in the Vite apps) | |
| Build | `tsx` 4 for the API in dev (watch); `tsup` 9 to build `apps/api` (it bundles `packages/shared`); Vite for web/admin. `packages/shared` exports its TypeScript source directly (no build step) | Use `pnpm -r` for the workspace (no Turborepo) |
| Lint / format | ESLint 10 (flat config) + typescript-eslint 8 + Prettier 3 | |

**Backend (`apps/api`)**

| Concern | Package | Major |
|---|---|---|
| HTTP | express | 5 |
| MongoDB ODM | mongoose (bundles mongodb driver 7.x) | 9 |
| Validation / OpenAPI | zod · @asteasolutions/zod-to-openapi | 4 · 9 |
| Redis client (sessions, cache, rate limits) | redis (node-redis) | 6 |
| Redis client (queues) | ioredis — used only by BullMQ, its long-standing default | 6 |
| Sessions | express-session · connect-redis (needs node-redis) | 1 · 11 |
| Rate limits | express-rate-limit · rate-limit-redis | 8 · 6 |
| Queues | bullmq | 6 |
| Auth | argon2 · otplib (TOTP) · csrf-sync (synchronizer-token CSRF stored in the session) | 0.45 · 13 · 4 |
| Security middleware | helmet · cors · Mongoose `sanitizeFilter` + own `rejectOperatorKeys` | 8 · 2 |
| Uploads / storage | multer · @aws-sdk/client-s3 | 2 · 3 |
| HTML sanitising (TipTap output) | sanitize-html | 2 |
| AI | @anthropic-ai/sdk (model from `ai-settings`) | 1 |
| PDFs | @react-pdf/renderer (worker) | 4 |
| Email | nodemailer (SMTP/Mailpit) · resend | 10 · 6 |
| Logging / errors | pino · pino-http · @sentry/node | 10 · 11 · 11 |

**Frontend (`apps/web`, `apps/admin`)**

| Concern | Package | Major |
|---|---|---|
| UI library | react · react-dom | 19 |
| Web app framework (SSR) | react-router + @react-router/dev (framework mode) | 8 |
| Admin bundler | vite | 8 |
| Styling | tailwindcss · shadcn (CLI) | 4 · 4 |
| Data fetching / tables | @tanstack/react-query · @tanstack/react-table | 5 · 9 |
| Forms | react-hook-form · @hookform/resolvers (zod) | 7 · 7 |
| i18n | i18next · react-i18next | 27 · 18 |
| Rich text (admin) | @tiptap/react | 3 |

**Testing**

| Concern | Package | Major |
|---|---|---|
| Unit / integration | vitest · supertest | 5 · 7 |
| Real DBs in tests | testcontainers · @testcontainers/mongodb (replica set) · @testcontainers/redis | 12 |
| E2E | @playwright/test | 1.65+ |
| Accessibility (E2E) | @axe-core/playwright | 4.14.0 (pinned) |
| Performance/SEO audit | lighthouse (`pnpm lighthouse`) | 13.6.0 (pinned) |

**Containers (pin to these tags)**

| Service | Image | Notes |
|---|---|---|
| mongo | `mongo:9.0` | Latest major, supported until Oct 2031. Single-node replica set `rs0`. Atlas in production (Q-11) must also run 9.0 |
| redis | `redis:8-alpine` | AOF on. Managed Redis in production must be 7.2+ (8 preferred) |
| storage | `rustfs/rustfs:1.0.6` | S3-compatible, API on 9000, console on 9001. **Dev only**; production uses Cloudflare R2 / AWS S3 through the same adapter |
| mailpit | `axllent/mailpit` (pin a version tag in T0.11) | Dev only |
| caddy | `caddy:2-alpine` | Production only |
| api / worker / web / admin | build from `node:26-slim` (multi-stage, non-root) | |

**Still open (client decisions, not stack):** hosting provider and account owner (Q-11), payment gateway (Q-02), CRM (Q-06). The adapters and mocks mean none of these block Phase 0.

## 2. High-level diagram

```
                         ┌──────────── Caddy (HTTPS) ────────────┐
 Visitor / Customer ───► │ binshahidnexus.com      → web       │
 Admin ────────────────► │ admin.binshahidnexus.com → admin    │
                         │ api.binshahidnexus.com  → api       │
                         └──────┬───────────────┬────────────┬───┘
                                │               │            │
                ┌───────────────▼──┐  ┌─────────▼───────┐  ┌─▼──────────────────────────┐
                │ web (React SSR)  │  │ admin (React    │  │ api (Express)               │
                │ site + portal    │──┤  Vite SPA)      │──┤ REST /v1 · auth · webhooks  │
                └──────────────────┘  └─────────────────┘  └──┬─────────┬─────────┬────┘
                                                              │         │         │
                                                         MongoDB     Redis ◄──── worker (BullMQ)
                                                       (replica set) sessions,    emails · WhatsApp
                                                                     cache,       PDFs · webhooks
                                                                     queues,      notifications
                                                                     rate limits
                 External: Claude API · Payment gateway · Email · WhatsApp · S3/R2 · CRM (all behind adapters)
```

## 3. Folder structure (target)

```
binShahid/
├─ CLAUDE.md
├─ docs/                              # this kit
├─ .claude/                           # Claude Code settings, skills, agents
├─ docker-compose.yml                 # dev: mongo, redis, api, worker, web, admin, storage, mailpit
├─ docker-compose.prod.yml            # prod: api, worker, web, admin, caddy (+ mongo/redis if self-hosted)
├─ Caddyfile
├─ .env.example
├─ pnpm-workspace.yaml
├─ packages/
│  └─ shared/src/
│     ├─ enums.ts                     # Country, Currency, SupplyModel, RfqStatus, PaymentStatus … (exact values)
│     ├─ schemas/                     # zod: rfq, enquiries (per form type), quotation, invoice, rate-item, faq …
│     ├─ money.ts                     # integer minor units, formatting, tier pricing
│     ├─ styles/theme.css             # design tokens (brand palette + shadcn semantic tokens) for web & admin
│     └─ types.ts
├─ apps/
│  ├─ api/
│  │  ├─ Dockerfile
│  │  ├─ src/
│  │  │  ├─ server.ts  app.ts  worker.ts
│  │  │  ├─ config/                   # env parsing (zod), db, redis
│  │  │  ├─ middleware/               # auth, requireRole, validate(zod), rateLimit, csrf, errorHandler, audit
│  │  │  ├─ routes/                   # mounts module routers under /v1/public, /v1/portal, /v1/admin, /v1/webhooks
│  │  │  ├─ lib/                      # cross-module helpers: counters (sequential numbers), pagination, cache, serialiser base, errors
│  │  │  ├─ modules/                  # one folder per domain: routes, controller, service, model, *.test.ts
│  │  │  │  ├─ auth/  admins/  customers/
│  │  │  │  ├─ content/ (pages, services, navigation, settings)  faqs/  media/
│  │  │  │  ├─ catalogue/ (categories, products)  rfqs/  service-requests/
│  │  │  │  ├─ quotations/  invoices/  payments/  ledger/  statements/
│  │  │  │  ├─ threepl/ (warehouses, receipts, movements, storage, pick-pack)
│  │  │  │  ├─ rate-cards/  leads/  chat/  reports/  notifications/  audit/
│  │  │  ├─ adapters/                 # payments/, email/, whatsapp/, crm/, ai/, storage/ (+ mocks)
│  │  │  ├─ jobs/                     # BullMQ queues & processors
│  │  │  ├─ pdf/                      # react-pdf templates
│  │  │  ├─ ai/                       # system prompt, tools, guardrails
│  │  │  └─ seed/                     # [PLACEHOLDER] seed data
│  │  └─ tests/                       # shared test setup/helpers + cross-module integration tests (see §3a)
│  ├─ web/                            # React Router framework mode (SSR)
│  │  ├─ Dockerfile
│  │  └─ app/
│  │     ├─ routes/                   # home, about, catalogue, product, 7 service pages (one template), rfq, contact, legal, account/*
│  │     ├─ components/  content/  lib/  i18n/en.json   # see apps/web/README.md
│  └─ admin/                          # React + Vite SPA
│     ├─ Dockerfile
│     └─ src/
│        ├─ pages/                    # dashboard, content, services, faqs, products, rfqs, service-requests,
│        │                            # quotations, invoices, payments, customers, ledger, 3pl, rate-cards,
│        │                            # leads, chats, reports, settings, users, audit-log
│        ├─ components/  lib/api.ts
├─ tests/
│  ├─ e2e/                            # Playwright
│  └─ ai-evals/
└─ scripts/                           # backup, restore, placeholder check
```

## 3a. Where tests live

| Kind | Location | Example |
|---|---|---|
| Unit + module integration (API) | Next to the code in the module, `*.test.ts` | `modules/ledger/ledger.service.test.ts` |
| Shared test setup, factories, DB/Redis helpers | `apps/api/tests/helpers/` | `tests/helpers/db.ts`, `tests/helpers/factories.ts` |
| Cross-module API integration (flows spanning several modules, access-control/IDOR suites) | `apps/api/tests/integration/` | `tests/integration/portal-access.test.ts` |
| Shared package unit tests | Next to the code | `packages/shared/src/money.test.ts` |
| Frontend unit tests | Next to the component, `*.test.tsx` | `apps/web/app/components/RfqBasket.test.tsx` |
| End-to-end (browser) | `tests/e2e/` (repo root, Playwright) | `tests/e2e/rfq-flow.spec.ts` |
| AI assistant evals | `tests/ai-evals/` (repo root) | `tests/ai-evals/must-handoff.eval.ts` |

## 4. API conventions

- Base path `/v1`. JSON only. Errors are always `{ error: { code, message, details? } }`.
- Public routes: `/v1/public/*` (catalogue, content, faqs, published rates, enquiries, rfqs, chat).
- Customer routes: `/v1/portal/*` (customer session required; every query filtered by `req.user.customerId`).
- Admin routes: `/v1/admin/*` (admin session + `requireRole(...)`).
- Webhooks: `/v1/webhooks/payments/:provider` (raw body, signature check, no session).
- Every route: `validate(zodSchema)` middleware → controller → service. No Mongo queries in controllers.
- Pagination: `?page=&limit=` (max 100). Sorting and filters are allow-listed, so user input never builds query operators.
- Country context: public routes take a `country` value (`AE`|`SA`) from the query or the `country` cookie. It's validated and required wherever catalogue or rates are returned.

## 5. Redis usage map

| Key / feature | Purpose |
|---|---|
| `sess:*` | Admin and customer sessions (connect-redis), separate cookie names |
| `rl:*` | Rate limits: login, forms, chat, webhooks (rate-limit-redis) |
| `cache:catalogue:{country}:*`, `cache:rates:{country}` | Short-lived caches (60–300 s), cleared when an admin updates the data |
| `bull:*` | BullMQ queues: `email`, `whatsapp`, `pdf`, `webhook`, `notify`, `crm` |
| `ai:budget:{yyyy-mm}` | AI monthly spend counter (AI-10) |
| `ai:session:{id}` | Short-term chat context (full transcript stored in MongoDB) |
| `idem:*` | Idempotency keys for form submits and webhook events (backed by unique indexes in MongoDB) |

## 6. Docker

**Dev — `docker compose up`** starts:

| Service | Image / build | Port |
|---|---|---|
| `mongo` | `mongo:9.0` with `--replSet rs0` + one-time init (single-node replica set) | 27017 |
| `redis` | `redis:8-alpine` (AOF on) | 6379 |
| `api` | `apps/api` (hot reload, mounted source) | 4000 |
| `worker` | `apps/api` running `worker.ts` | – |
| `web` | `apps/web` (dev server) | 3000 |
| `admin` | `apps/admin` (Vite) | 5173 |
| `storage` | `rustfs/rustfs` (pinned version) — S3-compatible storage + web console | 9000 / 9001 |
| `mailpit` | catches all dev emails | 8025 (UI) |

**Production — `docker-compose.prod.yml`:** multi-stage builds, non-root users, healthchecks, `restart: unless-stopped`, Caddy for HTTPS, no source mounts, secrets from env/secret files. Use MongoDB Atlas + managed Redis, or self-hosted containers with volumes, daily `mongodump` to off-site storage and Redis AOF.

## 7. Key design rules

1. **Money:** integers in minor units (fils/halalas) + currency `AED`/`SAR`. Never floats. All maths in `packages/shared/money.ts`.
2. **Transactions:** ledger posting, payment processing and invoice numbering run inside **MongoDB transactions** (`session.withTransaction`).
3. **Sequential numbers:** `counters` collection, atomic `findOneAndUpdate({key}, {$inc:{value:1}}, {upsert:true})` inside the transaction.
4. **Ledger:** append-only; the model blocks updates and deletes; corrections are `adjustment` entries; balances per customer **per currency** (aggregation pipeline).
5. **Payments:** only a verified webhook marks anything paid (signature + idempotency via a unique `transactionRef` index + amount check), processed through the `webhook` queue.
6. **AI:** answers only through tools that read **published** data; unknown → `create_lead` + handoff.
7. **Access control:** `requireRole` on every admin route; portal services always filter by the session's `customerId`; admin-only fields removed by response serialisers (`toPublicJSON`, `toPortalJSON`).
8. **NoSQL injection:** zod-validated input only, Mongoose `sanitizeFilter: true` + `strictQuery: true` set globally, a small `rejectOperatorKeys` middleware (400 on any key starting with `$` in body/params/query — `express-mongo-sanitize` is not used because it mutates `req.query`, which is read-only in Express 5), no raw user objects passed into queries.
9. **Adapters** for every third party, each with a mock.
10. **Feature flags** stored in the `settings` collection (cached in Redis): `customerPortal`, `showPricesPublic`, `offersCustomsBrokerage`, `offersInsurance`, `offersDoorToDoor`, `aiPricingAnswers`, `whatsappNotifications`, `arabicEnabled`.
11. **Audit log** middleware/service writes `audit-logs` for sensitive changes (prices, statuses, ledger, settings, roles).
12. **i18n/RTL:** no hard-coded UI strings; logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `text-start`).

## 8. Environments

| Env | How it runs | Payments | Email | AI |
|---|---|---|---|---|
| local | `docker compose up` | mock | Mailpit | real key, low budget |
| staging | VPS + `docker-compose.prod.yml` | gateway sandbox | real provider (test domain) | real key |
| production | VPS + `docker-compose.prod.yml` (+ Atlas / managed Redis) | live | real provider | real key + budget cap |
