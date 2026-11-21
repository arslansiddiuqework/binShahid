# START HERE — BinShahid Trading × Claude Code (beginner guide)

This kit turns the BinShahid Trading scope PDF into a project that **Claude Code** can build step by step, like a professional dev team.

**Tech stack:** Node.js + Express (backend) · React (website + admin panel) · MongoDB (database) · Redis (speed, sessions, background jobs) · Docker (runs everything with one command).
You don't need to know how to code. Your job: give the prompts, review, test in the browser, and answer business questions.

---

## 1. What is Claude Code?
Claude Code is Claude working **inside a project folder on your computer**. It can read files, write code, run commands and test, asking your permission for anything risky. It reads `CLAUDE.md` automatically every time it starts — that's the project's "rule book".

## 2. What's in this kit

| File / folder | What it is | Who uses it |
|---|---|---|
| `START_HERE.md` | This guide | You |
| `PROMPTS.md` | Ready-to-paste prompts, in order | You |
| `CLAUDE.md` | Project rule book (stack, workflow, business rules) | Claude (auto-loaded) |
| `docs/00-SCOPE-ANALYSIS.md` | Full analysis of the PDF: summary, roles, gaps, risks | You + Claude |
| `docs/01-PRD.md` | Every requirement with an ID + acceptance criteria | Claude |
| `docs/02-ARCHITECTURE.md` | Tech stack + folder structure | Claude |
| `docs/03-DATA-MODEL.md` | Database design | Claude |
| `docs/04-ROADMAP.md` | Phase 0–5 task checklist (~70 tasks) | Claude + you |
| `docs/05-AI-ASSISTANT-SPEC.md` | Chatbot rules + test cases | Claude |
| `docs/06-PAYMENTS-LEDGER-SPEC.md` | Quotes, invoices, payments, ledger | Claude |
| `docs/07-CONTENT-RULES.md` | Wording rules from the PDF (no "GCC", no guarantees…) | Claude + content writers |
| `docs/08-SECURITY-CHECKLIST.md` | Security/quality gate per phase | Claude |
| `docs/09-OPEN-QUESTIONS.md` | Decisions the client must make | **You** (get answers) |
| `docs/10-TRACEABILITY.md` | Every PDF bullet → requirement → task (proves full coverage) | You + Claude |
| `docs/PROGRESS.md` | Live progress log Claude updates | You (read anytime) |
| `docs/DECISIONS.md` | Why each technical choice was made | Claude |
| `.claude/settings.json` | Safety permissions (can't read secrets, can't force-push, asks before push) | Claude Code |
| `.claude/skills/` | Custom commands: `/next-task`, `/phase-review`, `/resume`, `/scope-check` | You type them |
| `.claude/agents/` | Specialist helpers: code reviewer, compliance reviewer, security auditor, QA tester | Claude uses them |
| `.env.example` | List of keys/settings the app needs | You fill a copy |

> ⚠️ `.claude` and `.env.example` start with a dot. On macOS they're hidden in Finder (press **Cmd+Shift+.** to show). Make sure they get copied.

## 3. What you need (one-time)
1. **A paid Claude plan** (Pro or Max) — or an Anthropic Console account. Claude Code uses it to log in.
2. **VS Code** (code editor) — https://code.visualstudio.com
3. **Git** — https://git-scm.com/downloads (on Windows this also lets Claude Code use its Bash tool)
4. **Node.js LTS** — https://nodejs.org (the website itself runs on Node)
5. **Docker Desktop** — https://www.docker.com/products/docker-desktop (on Windows it sets up WSL 2 for you; restart when asked). Docker runs MongoDB, Redis and all parts of the app in containers, so you don't install a database yourself. Open Docker Desktop once and leave it running while you work.
6. **pnpm** (package manager) — after installing Node.js, run `npm install -g pnpm` in a terminal.

## 4. Install Claude Code
Open a terminal (Windows: **PowerShell**; Mac: **Terminal**) and run:

**Windows (PowerShell):**
```powershell
irm https://claude.ai/install.ps1 | iex
```
**macOS / Linux:**
```bash
curl -fsSL https://claude.ai/install.sh | bash
```
Close the terminal, open a new one, and check:
```bash
claude --version
```
If it prints a version number, you're ready. (Prefer a visual app? The Claude desktop app has a **Code** tab that includes Claude Code.)

## 5. Set up the project folder
1. The project folder is **`~/Desktop/binShahid`**. It already contains this kit, the full folder structure (`apps/web`, `apps/admin`, `apps/api`, `packages/shared`) and the scope PDF in `docs/source/`.
2. The app folders are empty on purpose. Claude Code fills them in Phase 0.
3. Make sure the hidden `.claude` folder and `.env.example` are there (in Finder press **Cmd+Shift+.** to show hidden files).
4. Copy `.env.example` → rename the copy to `.env`. The local values already work with Docker; just change `SESSION_SECRET` and `CSRF_SECRET` to long random text, and add `ANTHROPIC_API_KEY` when you reach the chatbot task. (Claude is blocked from reading `.env` on purpose — you add secrets yourself.)
5. In VS Code: **File → Open Folder** → choose the folder. Open the terminal: **View → Terminal**.
6. Run:
```bash
git init
claude
```
7. The first time, Claude Code asks you to log in — follow the browser link.

## 6. Run the prompts
Open `PROMPTS.md` and paste them in order:

1. **Prompt 1** — Claude reads everything and explains it back (no code).
2. **Prompt 2** — Plan Phase 0 in Plan Mode (press **Shift+Tab** to switch modes).
3. Then just type **`/next-task`** again and again. Each time Claude completes one task: plans → builds → tests → reviews → updates docs → commits.
4. At the end of each phase type **`/phase-review 1`** (2, 3 …).
5. Next day: type **`/resume`**, then `/next-task`.

## 7. How to see the website
Everything runs in Docker. Start it with `docker compose up -d` (or ask Claude to). Then open:
- Website: http://localhost:3000
- Admin panel: http://localhost:5173
- API health check: http://localhost:4000/v1/health
- Test emails (every email the site "sends" lands here): http://localhost:8025
- File storage console (RustFS, S3-compatible): http://localhost:9001

To stop everything: `docker compose stop`. In Docker Desktop you can see every container and whether it's running.

## 8. Your responsibilities as project owner
- ✅ Get the client's answers to `docs/09-OPEN-QUESTIONS.md` (bank/gateway, prices, WhatsApp number, logo, etc.).
- ✅ Approve plans before big tasks.
- ✅ Click through the site after each phase and report problems in plain language.
- ✅ Never paste passwords/API keys into the chat — put them in `.env`.
- ✅ When Claude asks to run a command you don't understand, ask: *"what does this do?"*

## 9. The phases at a glance

| Phase | What the client gets |
|---|---|
| 0 Foundation | Docker set-up (MongoDB, Redis, API, website, admin), admin login with roles, testing set-up |
| 1 Website launch | All 11 pages, service enquiry forms, WhatsApp, SEO, AI chatbot (FAQ-based) |
| 2 Wholesale & quotations | UAE/KSA selector, product catalogue, MOQ, RFQ basket, quotation workflow |
| 3 Accounts & operations | Customers, invoices, ledger, statements, online payments, 3PL records |
| 4 AI pricing & automation | Rate cards, AI price answers, WhatsApp notifications, reports, optional Arabic |
| 5 Launch | Real data, live domain, backups, handover guide |

Good luck — start with **Prompt 1** in `PROMPTS.md`. 🚀
