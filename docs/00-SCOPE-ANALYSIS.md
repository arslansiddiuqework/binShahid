# 00 — Scope Analysis: BinShahid Nexus Website (UAE & KSA)

> Source: *BinShahid Nexus — Website Development Scope (UAE & KSA)*, 4 pages, 16 sections, dated 14 Nov 2026.
> **Updated 27 Nov 2026:** the scope was replaced by `docs/source/BinShahidNexus_Website_Development_Scope.pdf` (6 pages). Changes, re-phasing and assumptions are in `reviews/SCOPE-CHANGE-2026-11-27.md`; where this file disagrees, the PRD and that review win.
> This file is the analyst's reading of that document: what it asks for, what it implies, what is missing, and what is risky.
> Requirement IDs (e.g. `CAT-04`) are defined in `01-PRD.md`. Every PDF bullet is mapped in `10-TRACEABILITY.md`.

---

## 1. One-paragraph summary

BinShahid Nexus needs a **B2B website + customer platform** at `binshahidnexus.com` for **UAE and KSA only**. It is *not* an e-commerce shop. Visitors learn about 9 services, pick a country (UAE → AED, KSA → SAR), browse a country-filtered wholesale catalogue, build an **RFQ (Request for Quotation) basket** with MOQ validation, and pick one supply model (**Wholesale Supply, Amazon FBA or Noon FBN**). The sales team handles RFQs in an admin dashboard, sends quotations and invoices, and customers **pay approved invoices online** through a third-party gateway. Every payment updates a **customer ledger** (debits/credits, statements). A **grounded AI assistant** answers questions only from admin-approved FAQs and rate cards, and hands off to humans/WhatsApp when it doesn't know. Delivery is in **4 phases**. English first; Arabic later.

## 2. What kind of system this really is

| Layer | What it is | Notes |
|---|---|---|
| Marketing site | 11-item navigation, service pages, enquiry forms | SEO, CMS-editable, responsive |
| B2B catalogue | Country-scoped products, MOQ, price tiers, RFQ basket | **No cart checkout** |
| Quote-to-cash | RFQ → Quotation → Invoice → Payment link → Ledger | Core business workflow |
| Operations | 3PL records: inbound, stock movements, storage, pick/pack, dispatch | Admin-side mini-WMS |
| Finance | Customer ledger, statements, receipts | Record-keeping, **not banking** |
| AI | Chatbot with tool access to FAQ + rate-card DB only | Must never invent facts |
| Admin | Content, catalogue, rates, customers, RFQs, payments, reports, notifications | Role-based |

## 3. Actors / roles (derived)

The PDF names "admin", "sales", "customers". A workable role model:

| Role | Can do |
|---|---|
| **Visitor** (not logged in) | Browse, select country, build RFQ basket, submit enquiries, chat with AI |
| **Customer** (logged in, if enabled — see Q-04) | View *own* quotations, invoices, payments, ledger, statements; pay invoices |
| **Super Admin** | Everything, incl. users/roles, settings, gateway config |
| **Sales** | RFQs, quotations, customers, leads, payment links |
| **Accounts** | Invoices, ledger entries/adjustments, payments, statements, refunds |
| **Operations** | 3PL records, stock, dispatch |
| **Content Editor** | Pages, services, FAQs, products (no finance) |

## 4. Section-by-section reading

### §1 Portfolio & pages
- Exact main navigation (11 items) is specified — build it verbatim (`PAGE-06`).
- Every service page needs **description + process steps + its own enquiry form** (`PAGE-03`). Forms differ per service (see §4/§5 field lists).
- English launch but **Arabic later** → build i18n/RTL-ready from day one so Arabic isn't a rewrite (`PAGE-05`).

### §2 Country settings
- Hard rule: **never write "GCC"** anywhere as a market label (`CTRY-01`). Treat as a content lint rule.
- Country is a **global context** (cookie/URL) that changes catalogue, MOQ, price, currency and service rates.

### §3 Catalogue & RFQ
- Country must be selected **before** browsing (gate/modal) (`CAT-01`).
- "Applicable country price **where enabled**" → price visibility is a per-product/per-country toggle (`CAT-02`).
- Multiple products + quantities into an RFQ basket; MOQ validated; tiered pricing supported (`CAT-03..05`).
- **One** supply model per RFQ (`CAT-06`).
- Prices are **indicative** — disclaimer required (`CAT-09`).

### §4 Amazon FBA / Noon FBN
- Dedicated request form (marketplace, destination country, product/SKU, quantities, prep requirements) (`MKT-02`).
- Quotation **before** any work is confirmed (`MKT-03`). Marketplace-rules disclaimer (`MKT-04`).

### §5 China sourcing & logistics
- Rich enquiry form (cartons, dimensions, gross weight, shipping method, etc.) (`CHN-02`).
- Quotation must support **itemised cost lines** (product, China local, freight, insurance, destination, duties/taxes, delivery) (`CHN-03`) → the Quotation model needs flexible typed line items.
- **Compliance rule:** do not advertise customs brokerage, insurance or door-to-door unless actually available → implement as admin **feature flags** that hide/show those claims (`CHN-04`).

### §6 3PL & rate card
- 10 services, 7 pricing units, minimum charges, conditions, country rates, tiers, **effective dates** (`TPL-01..03`) → rate cards need versioning by date.
- Admin operational records (`TPL-04`) — this is a lightweight warehouse log, not a full WMS.
- Only **published** rates shown publicly (`TPL-05`).

### §7 Virtual Assistant · §8 Private Label
- Content + package/pricing models (monthly, per-listing, project) (`VA-*`).
- **No guarantees** about brand registry, approvals or launch outcomes (`PL-03`).

### §9 Customers & ledger
- Customer profile fields specified (`CUST-01`).
- Ledger: dated debit/credit, invoices, payments, outstanding balance; statements downloadable/shareable (`LED-01..02`).
- Auto credit entry on verified payment (`LED-03`).
- Strict row-level access (`LED-04`). "Not a banking service" disclaimer (`LED-05`).

### §10 Payments
- Pay **only** against approved quotations/invoices — via admin-issued payment link (`PAY-01, PAY-03`).
- Full or partial/advance payments (`PAY-04`); statuses Pending/Paid/Failed/Refunded (`PAY-05`).
- Ledger/invoice updated **only after verified** success (i.e. server-side webhook verification, not the browser redirect) (`PAY-06`).
- **Never store card data** → hosted payment page / redirect (`PAY-08`).
- Gateway not yet chosen → build a **provider-agnostic adapter** + mock provider (`PAY-09`).

### §11 AI assistant
- The most safety-critical feature. The AI may only answer from **approved, current** FAQ + rate data, and must refuse to invent rates, stock, customs charges, timelines, approvals or availability (`AI-06`).
- Fallback = collect lead details → admin dashboard / email / CRM + offer WhatsApp/human (`AI-07..09`).
- Implementation: LLM with **tool calls** into the database (no free-text knowledge), strict system prompt, conversation logging, evals.

### §12 Admin & notifications
- RFQ statuses fixed: **New → Under Review → Quotation Sent → Accepted → Closed** (`ADM-02`).
- Notifications for RFQs, enquiries, chatbot leads, payments via email and/or WhatsApp (`ADM-03..04`).

### §13 Security, reporting, technical
- Secure auth, RBAC, SSL, backups, privacy (`SEC-*`); SEO, analytics, CMS (`TECH-*`); 7 basic reports (`RPT-01`).

### §14 Phases
| Phase | PDF scope |
|---|---|
| 1 Website launch | Portfolio, service pages, contact/WhatsApp, enquiry forms, English, responsive, SEO basics, **initial AI chatbot with approved FAQs** |
| 2 Wholesale & quotations | Country selector, catalogue, availability, MOQ/pricing, RFQ basket, admin quotation workflow, 3 request types |
| 3 Accounts & operations | Customer profiles, ledger, statements, invoices, 3PL records, payment gateway |
| 4 AI pricing & automation | Rate cards, FAQ management, AI pricing answers, human handoff, notifications, reporting, optional Arabic |

### §15 Exclusions — treat as hard "do not build"
No Shopify · only 3 supply models (no direct single-order fulfilment) · no public cart checkout · real prices/rates/MOQs supplied by client · gateway fees/approval separate · Arabic translation, mobile apps, extras quoted separately.

### §16 Open items — see `09-OPEN-QUESTIONS.md` (Q-01 … Q-05 from the PDF, plus gaps found below).

## 5. Gaps & implied requirements (not written in the PDF, but needed)

| # | Gap | Why it matters | Proposed handling |
|---|---|---|---|
| G-01 | **Quotation object** is never defined (fields, validity, PDF, acceptance) | RFQ status "Quotation Sent / Accepted" needs it | Quotation with typed line items, validity date, terms, PDF, customer accept link |
| G-02 | **Invoice object** not defined (numbering, VAT, due date, partial payment status) | Payments & ledger depend on it | Invoice with sequential number per country, VAT line, statuses Draft/Issued/Partially Paid/Paid/Void |
| G-03 | **VAT**: UAE 5%, KSA 15%; KSA (ZATCA) and UAE e-invoicing rules may apply to invoices | Legal/tax exposure | Make VAT configurable per country; flag e-invoicing compliance as client/accountant decision (Q-08) |
| G-04 | **Multi-currency ledger** (AED + SAR customers) | A single balance across currencies is wrong | Ledger balance per customer **per currency** |
| G-05 | Gateway settlement currency vs SAR invoices | Gateway may not accept SAR | Confirm (Q-02); store charged currency + amount |
| G-06 | Who **accepts** a quotation | Status "Accepted" | Customer accepts via secure link or admin marks accepted |
| G-07 | Stock shown publicly as number or status? | Commercial sensitivity | Show status (In stock / Limited / On request) by default; admin toggle |
| G-08 | Per-service enquiry form fields for VA, PL, 3PL | Only China & FBA fields are listed | Define sensible field sets (see PRD §4) and let admin edit copy |
| G-09 | File uploads on enquiry forms (specs, photos, packing lists) | Common for sourcing | Optional uploads, size/type-limited, virus-safe storage |
| G-10 | Spam/bot protection on forms & chat | Public forms attract spam; AI costs money | Cloudflare Turnstile + rate limiting |
| G-11 | Privacy law: UAE PDPL & KSA PDPL; cookie consent | §13 "privacy-conscious" | Privacy policy, consent checkbox, cookie banner, data retention policy (Q-09) |
| G-12 | Refund accounting | Status "Refunded" exists | Refund = reversing ledger debit entry, never delete |
| G-13 | Ledger immutability | Audit trail | Append-only; corrections via adjustment entries with reason + actor |
| G-14 | Statement "shareable" | Security | Expiring signed links |
| G-15 | Customer view of 3PL inventory | Not stated | Admin-only in v1; optional customer view later (Q-10) |
| G-16 | AI chatbot provider, cost cap, logging, languages | Not stated | Claude API via tools; monthly budget cap; transcripts stored; English only until Arabic phase |
| G-17 | Audit log for admin actions | Finance + RBAC | Log who changed prices, ledger, statuses |
| G-18 | Timezones / number formats | UAE (Asia/Dubai, UTC+4) vs KSA (Asia/Riyadh, UTC+3) | Store UTC, display local; currency formatting per locale |
| G-19 | Legal pages | Not listed | Terms, Privacy, Cookie, Refund/Payment terms pages |
| G-20 | Phase-ordering tension: chatbot (Phase 1) needs FAQ data, but "FAQ management" is in Phase 4 | Dependency | Phase 1 ships a basic FAQ list editable in the admin panel; Phase 4 adds full workflow + rate-card answers |

## 6. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| AI states a wrong price / promise | Legal & commercial | Tool-only answers, refusal rules, eval test-suite, "indicative" wording, human handoff |
| Gateway approval delayed (§10 note) | Phase 3 blocked | Adapter + mock provider; build everything except live keys |
| Client data (prices, MOQs, rates) late | Empty site | Seed with clearly-marked placeholder data; admin import (CSV) |
| Scope creep (Shopify, cart, single-order fulfilment) | Budget | Exclusions enforced in `CLAUDE.md` |
| Misleading service claims (customs, insurance, guarantees) | Compliance | Content rules (`07-CONTENT-RULES.md`) + feature flags + compliance-review agent |
| Ledger errors | Financial trust | Integer minor units, append-only, reconciliation tests |

## 7. Bottom line

The PDF is a solid functional scope. To be buildable it needs: the **Quotation/Invoice model** (G-01/G-02), **VAT/e-invoicing decision** (G-03), **per-currency ledger** (G-04), and answers to the **5 PDF questions + 5 added questions**. All of these are captured in the kit so Claude Code can build in the right order and stop when a client decision is needed.
