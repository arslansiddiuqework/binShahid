---
name: phase-review
description: End-of-phase quality gate — verifies every requirement of a phase against the PRD, traceability matrix, security checklist and tests.
argument-hint: "[phase number 0-5]"
disable-model-invocation: true
---

Run the end-of-phase review for **Phase $ARGUMENTS**.

1. List every task in Phase $ARGUMENTS from `docs/04-ROADMAP.md` and its status.
2. For each requirement ID in this phase (from `docs/10-TRACEABILITY.md`), check its acceptance criteria in `docs/01-PRD.md` against the actual code. Mark each: ✅ met (with evidence: file/test), ⚠️ partial, ❌ missing.
3. Run: `pnpm check`, `pnpm test:e2e`, and `pnpm ai:eval` (phases 1 and 4). Report results.
4. Go through `docs/08-SECURITY-CHECKLIST.md`; tick items with evidence.
5. Use the `security-auditor` subagent (phases 1, 3, 5) and `compliance-reviewer` subagent (all phases with user-facing text) and include their findings.
6. Use the `qa-tester` subagent to walk the phase's main user flow end to end.
7. Write `docs/reviews/PHASE-$ARGUMENTS-REVIEW.md` with: summary, requirement table, test results, security results, open issues (must-fix vs nice-to-have), client questions still blocking.
8. Fix all must-fix issues (or list them as new tasks in the roadmap), then update `PROGRESS.md`.
9. Tell me if the phase is ready for client review on staging.
