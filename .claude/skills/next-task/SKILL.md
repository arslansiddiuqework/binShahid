---
name: next-task
description: Pick up and complete the next unchecked task from docs/04-ROADMAP.md (or a specific task ID), following the project workflow end to end.
argument-hint: "[optional task id, e.g. T2.05]"
disable-model-invocation: true
---

Complete roadmap task: $ARGUMENTS (if empty, use the first unchecked task in `docs/04-ROADMAP.md`).

Follow these steps exactly:

1. **Orient**
   - Read `docs/PROGRESS.md` and the task line in `docs/04-ROADMAP.md`.
   - Read every requirement ID mentioned in the task from `docs/01-PRD.md`, plus any spec it depends on (`03-DATA-MODEL.md`, `05-AI-ASSISTANT-SPEC.md`, `06-PAYMENTS-LEDGER-SPEC.md`, `07-CONTENT-RULES.md`).
   - If the task is marked 🛑, check `docs/09-OPEN-QUESTIONS.md`. If unanswered, use the documented safe default and note it.

2. **Plan** — write a short plan: files to create/change, requirement IDs covered, acceptance criteria, tests to add. If the task touches more than ~8 files or the database schema, show the plan and wait for my "go".

3. **Build** in small steps. Follow every rule in `CLAUDE.md` (money as integers, adapters, i18n strings, zod validation, explicit access control, content rules).

4. **Test & verify**
   - Add/adjust unit/integration tests; add Playwright E2E when the task completes a user flow.
   - Run `pnpm check` (and `pnpm test:e2e` / `pnpm ai:eval` if relevant). Fix until green.
   - For UI: run the app and check 375px, 768px and 1280px widths.

5. **Review** — use the `code-reviewer` subagent on the diff. For user-facing text, also use `compliance-reviewer`. Fix any must-fix findings.

6. **Record**
   - Tick the task `[x]` in `docs/04-ROADMAP.md`.
   - Update the matching rows in `docs/10-TRACEABILITY.md` (☑ when verified).
   - Add a log entry at the top of `docs/PROGRESS.md` (done, files, tests + results, follow-ups) and update "Current status".

7. **Commit** — `git add` the changes and commit: `feat(<task id>): <summary> [<REQ IDs>]`. Do not push.

8. **Report** to me in 3–6 lines: what was done, how it was verified, anything I need to decide, and the next task ID.
