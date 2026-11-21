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

**New here?** Read `START_HERE.md`, then `PROMPTS.md`.
The original scope PDF is in `docs/source/`.

> The folders are empty on purpose. Claude Code creates the code, configs and Docker files in Phase 0 (see `docs/04-ROADMAP.md`) using the latest stable versions.
