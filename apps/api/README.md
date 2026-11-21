# apps/api — Backend (Node.js + Express + MongoDB + Redis)

REST API at `/v1` plus a BullMQ **worker** process. See `docs/02-ARCHITECTURE.md`.

```
src/
├─ server.ts / app.ts      # HTTP server + Express app        (created in T0.01 / T0.12)
├─ worker.ts               # BullMQ worker entrypoint          (T0.13)
├─ config/                 # env parsing (zod), MongoDB & Redis connections
├─ middleware/             # auth, requireRole, validate, rateLimit, csrf, errorHandler, audit
├─ routes/                 # mounts module routers under /v1/public, /v1/portal, /v1/admin, /v1/webhooks
├─ lib/                    # cross-module helpers: counters, pagination, cache, serialiser base, errors
├─ modules/<domain>/       # routes → controller → service → model + *.test.ts for each domain
├─ adapters/               # payments, email, whatsapp, crm, ai, storage — each with a mock
├─ jobs/                   # queues & processors: email, whatsapp, pdf, webhook, notify, crm
├─ pdf/                    # quotation, invoice, receipt, statement templates
├─ ai/                     # chatbot system prompt, tools, guardrails
└─ seed/                   # [PLACEHOLDER] seed data + create-admin script
tests/
├─ helpers/                # shared setup, factories, DB/Redis helpers
└─ integration/            # cross-module flows and access-control (IDOR) suites
```
Unit and module tests sit next to the code (`*.test.ts`); see `docs/02-ARCHITECTURE.md` §3a.
Route groups: `/v1/public/*` · `/v1/portal/*` (customers) · `/v1/admin/*` (staff) · `/v1/webhooks/*`
