---
name: scope-check
description: Check a proposed feature, change request, or piece of text against the scope PDF rules, PRD and exclusions before building it.
argument-hint: "[feature idea or change request]"
disable-model-invocation: true
---

Check this against the project scope: **$ARGUMENTS**

1. Search `docs/01-PRD.md` for matching requirement IDs.
2. Check the exclusions (PRD §12, OUT-01..06) and `docs/07-CONTENT-RULES.md`.
3. Answer with one verdict:
   - **IN SCOPE** — cite requirement IDs and the roadmap task where it belongs.
   - **IMPLIED / GAP** — not written in the PDF but needed; cite the gap ID from `docs/00-SCOPE-ANALYSIS.md` §5 or propose a new one.
   - **OUT OF SCOPE** — cite the exclusion; explain it should be quoted separately.
   - **NEEDS CLIENT DECISION** — add a new row to `docs/09-OPEN-QUESTIONS.md`.
4. Do not write code in this command.
