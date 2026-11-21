# BinShahid Trading — B2B Platform (UAE & KSA)

Monorepo for **binshahidtrading.com**.

| Folder | What it is | Local URL |
|---|---|---|
| `apps/web` | **User website** + customer portal (React, server-rendered for SEO) | http://localhost:3000 |
| `apps/admin` | **Admin dashboard** (React + Vite) | http://localhost:5173 |
| `apps/api` | **Backend API** + background worker (Node.js + Express) | http://localhost:4000/v1 |
| `packages/shared` | Shared form rules (zod), enums, money helpers | – |
| `docs/` | Scope analysis, PRD, roadmap, specs, progress log | – |
| `tests/` | End-to-end (Playwright) and AI evaluation tests | – |
| `scripts/` | Backup, restore, placeholder checks | – |

**Stack:** Node.js + Express · React · MongoDB · Redis · Docker · TypeScript · pnpm workspaces

**Run locally** (Node 26, pnpm 12):

```bash
pnpm install
pnpm dev:web      # http://localhost:3000
pnpm dev:api      # http://localhost:4000/v1/health
pnpm dev:admin    # http://localhost:5173
pnpm check        # typecheck + lint + tests
```

**New here?** Read `START_HERE.md`, then `PROMPTS.md`.
The original scope PDF is in `docs/source/`.

> Docker files arrive in T0.11. Progress is tracked in `docs/PROGRESS.md`.
