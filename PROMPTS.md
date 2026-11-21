# PROMPTS — copy & paste these into Claude Code, in order

> Paste **one prompt at a time**. Wait for Claude to finish and report before sending the next.
> Commands starting with `/` are custom commands that are already set up in `.claude/skills/`.

---

## ▶ Prompt 1 — First session: understand the project (no code yet)

```
You are the lead engineer on this project. Before writing any code:

1. Read CLAUDE.md and every file in docs/ (00 to 10, PROGRESS, DECISIONS).
2. Read the original scope PDF if it is in the repo (docs/source/).
3. Give me a summary in your own words: what we're building, the 4 phases, the non-negotiable business rules, and the out-of-scope items.
4. List anything in the docs that looks inconsistent, missing or risky, and any client questions from docs/09-OPEN-QUESTIONS.md that block Phase 0 or Phase 1.
5. Confirm the tech stack in docs/02-ARCHITECTURE.md or propose changes with reasons (record any change as a new ADR in docs/DECISIONS.md, but don't apply it until I approve).

Do not write any application code in this step.
```

---

## ▶ Prompt 2 — Plan Phase 0 (use Plan Mode)

Press **Shift+Tab** until you see "plan mode", then paste:

```
Create a detailed implementation plan for Phase 0 (tasks T0.01 to T0.10 in docs/04-ROADMAP.md).
For each task: the exact commands you'll run, files you'll create, packages (latest stable), and how you'll verify it.
Check the official docs (Express, React Router, Vite, Mongoose, BullMQ, Docker) for current setup commands instead of relying on memory.
The end result of Phase 0 must be: `docker compose up` starts everything and I can log in to the admin panel.
```
Review the plan. If happy, approve it and let Claude start.

---

## ▶ Prompt 3 — Build task by task (repeat this for the whole project)

```
/next-task
```
That's it. Claude picks the next unchecked task, plans, builds, tests, reviews, updates the docs and commits.
To run a specific task: `/next-task T2.05`

Repeat `/next-task` until the phase is done.

---

## ▶ Prompt 4 — End of each phase

```
/phase-review 1
```
(Use 0, 1, 2, 3, 4 or 5.) Fix what it finds, then deploy to staging and show the client.

---

## ▶ Prompt 5 — Starting a new session (next day, after closing the terminal)

```
/resume
```
Then: `/next-task`

---

## ▶ Useful extra prompts

**Client sent answers to open questions**
```
The client answered these questions: <paste answers, e.g. Q-02: Telr, AED and SAR>.
Update docs/09-OPEN-QUESTIONS.md and docs/DECISIONS.md, list which roadmap tasks are now unblocked or need changes, and update the roadmap. Don't write code yet.
```

**New feature request from client**
```
/scope-check <describe the request>
```

**Something is broken**
```
Bug: <what you did> → <what happened> → <what you expected>. Error message: <paste>.
Find the root cause, write a failing test that reproduces it, fix it, and confirm the test passes. Update PROGRESS.md.
```

**Fill the site with real client data**
```
Here is the client's data: <paste or attach CSV/text>. Import it into the correct collections (products / rate items / FAQs / services), replacing [PLACEHOLDER] entries. Show me a summary of what changed and anything that failed validation.
```

**Write or improve page content**
```
Write the content for the <page name> page following docs/07-CONTENT-RULES.md and the PRD requirement for that page. Professional B2B tone, UAE and KSA only. Put it in the CMS seed, then run the compliance-reviewer agent on it.
```

**Prepare deployment**
```
Prepare a production deployment plan for binshahidtrading.com using docker-compose.prod.yml on a VPS with Caddy (HTTPS), MongoDB Atlas (or self-hosted Mongo with backups), managed Redis and S3/R2 storage: env vars, DNS, email SPF/DKIM/DMARC, backups, monitoring, and a go-live checklist. Write it to docs/DEPLOYMENT.md. Don't deploy anything.
```

**Check full coverage of the scope PDF**
```
Go through docs/10-TRACEABILITY.md row by row and verify each item in the actual code. Mark anything not truly done, and add missing work as new tasks in docs/04-ROADMAP.md.
```

**Explain something to me (I'm not a developer)**
```
Explain in simple words what you just built, how I can see it in the browser, and how the client would use it in the admin panel.
```

---

**Docker isn't working / something won't start**
```
`docker compose up` fails (or service <name> keeps restarting). Check `docker compose ps` and the logs, find the cause, fix it, and explain in simple words what was wrong.
```

## 🧠 Tips for getting great results
- **One task per message.** Big vague prompts ("build the whole website") give worse results.
- Use **Plan Mode** (Shift+Tab) for anything big; review the plan before approving.
- If Claude goes the wrong way, press **Esc** to stop it, then explain the correction.
- Use `/clear` between unrelated big tasks to keep its context fresh (all progress is saved in the docs and git).
- Use `/compact` if a long session gets slow.
- When Claude asks permission for a command and you're unsure, ask it: "what does this command do?"
- Never paste passwords or API keys into the chat — put them in the `.env` file yourself.
