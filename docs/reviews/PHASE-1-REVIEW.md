# Phase 1 review — Website launch

Date: 28 Nov 2026 · Branch: `feat/web-frontend` · Reviewer: Claude Code (`/phase-review 1`), with the `security-auditor` and `qa-tester` agents; compliance from the T1.17 `compliance-reviewer` pass.

## Summary
The public website is built and tested. It covers:
- Every page in the main navigation.
- Service pages with steps, FAQs and forms.
- Catalogue and RFQ basket, with prices shown only to logged-in customers.
- Success stories, social links, and the 3PL "coming soon" page.
- The AI chat widget with lead capture and WhatsApp handoff.
- Email notifications, SEO, consent-aware analytics, the CSP and security headers, and the audit log.

The security audit found no critical or high issues. It found three medium spam-protection gaps, and all three are **fixed in this review** (details below).

Two things keep Phase 1 from being formally closed:
1. **T1.13 (AI eval run)** needs an `ANTHROPIC_API_KEY` that the owner adds to `.env`. Until then the assistant runs with the AI turned off, and visitors get the WhatsApp/lead-form fallback.
2. **Staging deploy** needs a server and domain (T5.02 / DEPLOY.md). There is none yet, so the client review can only happen on a local or shared dev stack.

## Tasks
| Task | Status | Evidence |
|---|---|---|
| T1.01 Pages + services CMS | ✅ | `content.int.test.ts`; admin editors |
| T1.02–T1.03 Shell + navigation | ✅ | QA walk: nav labels exactly per PAGE-06; `site.spec.ts` at 3 widths |
| T1.04 FAQs | ✅ | `faqs.int.test.ts` (drafts never public) |
| T1.05–T1.06 Home, About, Contact | ✅ | QA walk 200 + SSR + meta; form E2E in `site.spec.ts` |
| T1.07 Form system | ✅ | `submissions.int.test.ts`; QA: `SR-AE-2026-000001` → Mailpit (team + customer), record in DB |
| T1.08–T1.10 Service pages | ✅ | QA: 6 live service pages with numbered steps, FAQ block, form; PL "no guarantee" copy |
| T1.11 WhatsApp | ✅ | Falls back to Contact until the number is supplied (Q-05) |
| T1.12 AI chatbot v1 | ✅ | `chat.int.test.ts` (8, incl. new Turnstile test); disabled → handoff, no 500 (QA) |
| **T1.13 AI eval run** | ⏳ blocked | Suite exists (`tests/ai-evals`, 13 cases incl. price-disclosure case); needs the owner's API key |
| T1.14 Email notifications | ✅ | QA walk (Mailpit) + `submissions.int.test.ts` |
| T1.15 SEO | ✅ | `seo.test.ts`; sitemap 28 URLs; robots/noindex gated by `SITE_INDEXABLE` |
| T1.16 Analytics | ✅ | `analytics.test.ts`; nothing loads before consent |
| T1.17 Compliance | ✅ | `T1.17-COMPLIANCE-REVIEW.md`; QA: 0 × "GCC", UAE/KSA only |
| T1.18 Responsive + a11y | ✅ | axe 48/48 at 375/768/1280; Lighthouse mobile 92–100 / 100 / 100 / 100 |
| T1.19 Security baseline | ✅ | `csp.test.ts`; QA header check (web + API) |
| T1.20 Audit log | ✅ | `audit.int.test.ts`; admin viewer |
| T1.22–T1.27 Scope update items | ✅ | Rebrand, login-only prices (QA: `priceTiers: []` for visitors on 19 products), 3PL coming soon, VA packages, social links, success stories |
| T1.28 Audit follow-ups (low) | new | Added by this review; before production |

## Requirements (Phase 1 rows of `10-TRACEABILITY.md`)
| Requirement | Result | Note |
|---|---|---|
| PAGE-01/02 About, contact | ⚠️ | Built; waits for the founder bio/photo, address and contact details (Q-05, Q-12) |
| PAGE-03, FORM-01 Service pages + forms | ✅ in code | Turnstile site key/secret are needed in production (now enforced, see below) |
| PAGE-04, PAGE-06, PAGE-09 | ✅ | |
| STORY-01/02/05, SOC-01 | ✅ | |
| STORY-03/04 | ⚠️ | YouTube/Vimeo embeds done; uploaded video waits on Q-18 |
| CTRY-01, MKT-04, CHN-01/02/04, VA-01..03, PL-01..03 | ✅ | |
| CAT-02 / AI-11 (no prices to visitors) | ✅ for Phase 1 | Logged-in prices arrive with T2.14; the AI eval case runs with T1.13 |
| AI-01/06/07/08/09 | ⚠️ | Built and tested with a mock AI; real-model eval = T1.13 |
| AI-02 FAQ library | ✅ basic | Full version in T4.03 (traceability corrected from ☐ to ◐) |
| ADM-03/04 notifications | ✅ email | WhatsApp/CRM channels in Phase 4 |
| SEC-03..05, TECH-01..03 | ✅ | Backups and monitoring are T5.03 |

## Test results (28 Nov 2026)
| Suite | Result |
|---|---|
| `pnpm check` (typecheck + lint + unit) | ✅ shared 15, web 18, admin 3, api 42 |
| Integration (Testcontainers) | ✅ 78/78 |
| Playwright E2E (functional + axe, 3 widths) | ✅ 108/108 (60 functional + 48 accessibility) |
| `pnpm audit --prod` | ✅ no known vulnerabilities |
| Lighthouse mobile (production build, 10 pages) | ✅ performance 92–100; accessibility, best practices, SEO 100 |
| `pnpm ai:eval` | ⏳ not run: no API key (T1.13) |

## Security results
`security-auditor` found 0 critical, 0 high, 3 medium, 5 low and 2 info issues.

**Fixed in this review (the three medium issues)**
1. **Chat Turnstile could be skipped.** Sending a made-up session token used to start a new session with no spam check. Now the check runs whenever a new session is created (`chat.service.ts`, `chat.routes.ts`).
2. **Turnstile failed open.** If the secret was missing, every check passed. Now the API refuses to start in production without `TURNSTILE_SECRET_KEY` (`config/env.ts`, `.env.example`). The call to Cloudflare times out after 5 s and refuses the submission if Cloudflare can't be reached (`lib/turnstile.ts`).
3. **`POST /v1/public/leads` had no Turnstile.** It now requires one, and the chat lead form shows the Turnstile widget (`submissions.routes.ts`, `chat-widget.tsx`).
- Regression test for all three: `chat.int.test.ts`, "needs Turnstile for every new session and for chat-form leads, even with a made-up session token".

**Also fixed (two low issues)**
- Uploaded form bodies (multipart) are checked again for `$` operator keys after parsing.
- HTML fields in service content are cleaned on save, the same way page HTML already was.

**Remaining low and info items → T1.28 (before production)**
- Chat transcripts have no retention limit yet (needs Q-09).
- The self-hosted MongoDB profile has no authentication.
- Caddy doesn't wait for api/web to be healthy.
- `/v1/admin/*` and OpenAPI can be reached on the public API domain (still behind session, CSRF and roles).
- Content and settings routes check their input inside the service, not with `validate()`.
- Uploaded files are held in memory before the Turnstile check.
- Accepted for now (info): the 2FA prompt appears only after a correct password, which confirms the password.

**Checklist (`08-SECURITY-CHECKLIST.md`) confirmed with evidence:**
- Every `/v1/admin/*` route has `requireAdmin` + `requireRole`.
- No price, draft or admin-only field leaks.
- NoSQL guards: `sanitizeFilter`, `rejectOperatorKeys`, zod.
- Uploads: type checked from bytes, ≤ 10 MB, private storage.
- HTML sanitised; video embeds allow-listed.
- CSP and headers; cookies + CSRF.
- Rate limits on login, forms and chat.
- Argon2id passwords + 2FA.
- AI tools read only published data, with a budget cap and card-number stripping.
- Logs redact auth headers and cookies; no secrets in client bundles.
- Production containers run as non-root and read-only; only Caddy is published; Redis has a password and AOF.

## QA walk (`qa-tester`)
The main visitor flow passed end to end against the dev stack:
- Pages render on the server with meta tags.
- No prices for visitors; the indicative-price disclaimer is shown.
- robots.txt and sitemap.xml are correct.
- An enquiry submits, gets a reference, and sends emails.
- Chat with the AI off falls back to WhatsApp/lead form without errors.
- Security headers are present.

It also found two low defects, both **fixed**:
- The legal pages had no meta description. They now have one each.
- The RFQ, RFQ submit/confirmation and enquiry-received pages had relative canonical URLs. They are now absolute.

The QA test enquiry `SR-AE-2026-000001` stays in the dev data.

## Open issues
**Must fix before Phase 1 is closed**
1. T1.13: run `pnpm ai:eval` once the API key is in `.env`; must-refuse and must-handoff cases need to pass 100%.

**Before production (not blocking the client review)**
2. T1.28 audit follow-ups (above).
3. A staging server for the client review (DEPLOY.md, T5.02).
4. Real content: brand, founder, contact, legal texts and success stories (T5.01).

## Client questions still blocking
- Q-01/Q-02: payments.
- Q-04: customer portal and logins, which also gate the customer-only prices.
- Q-05: notification email and WhatsApp number.
- Q-09: privacy and retention.
- Q-12: brand assets.
- Q-16–Q-21: points, referrals, commissions, social links, uploaded videos, 3PL launch.

## Verdict
**Phase 1 is feature-complete and ready for a client walkthrough**, with the AI assistant shown in its fallback mode. It is **not yet ready for a staging review** because there is no staging server. The phase closes once T1.13 passes with the owner's API key.
