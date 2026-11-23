# 10 — Traceability Matrix (PDF → Requirement → Phase → Task)

Proves **every bullet in the scope PDF** is covered. Claude Code must keep the *Status* column updated (`☐` todo, `◐` in progress, `☑` done & verified).
Task IDs refer to `04-ROADMAP.md`.

| PDF § | PDF bullet (paraphrased) | Req ID(s) | Phase | Task(s) | Status |
|---|---|---|---|---|---|
| Objective | Professional B2B site: services, country catalogue, RFQs, pay invoices, AI assistant | All | 1–4 | — | ☐ |
| Objective | Shopify excluded | OUT-01 | — | CLAUDE.md rule | ☑ |
| 1 | Company profile, founder intro, capabilities, contact | PAGE-01, PAGE-02 | P1 | T1.05, T1.06 | ◐ |
| 1 | Service pages: description, process steps, enquiry forms | PAGE-03, FORM-01 | P1 | T1.07–T1.10 | ◐ |
| 1 | Responsive desktop/tablet/mobile | PAGE-04 | P1 | T1.03, T1.18 | ☑ |
| 1 | English launch, Arabic later | PAGE-05 | P1 / P4 | T0.06, T4.11 | ◐ |
| 1 | Main navigation (11 items) | PAGE-06 | P1 | T1.03 | ☑ |
| 2 | UAE & KSA only; no "GCC" label | CTRY-01 | P1 | T0.08, T1.17 | ☑ |
| 2 | Country selector drives availability, MOQ, pricing, currency | CTRY-02 | P2 | T2.01 | ☑ |
| 2 | AED for UAE, SAR for KSA | CTRY-03 | P2 | T2.01 | ☑ |
| 2 | Admin config of country availability, prices, MOQs, service rates | CTRY-04 | P2 / P4 | T2.02, T4.01 | ☐ |
| 3 | Select country before browsing; only available products | CAT-01 | P2 | T2.03 | ☑ |
| 3 | Product page fields incl. price where enabled | CAT-02 | P2 | T2.04 | ☑ |
| 3 | Quantities for multiple products → RFQ basket | CAT-03 | P2 | T2.05 | ◐ |
| 3 | MOQ validation; quantity price tiers | CAT-04, CAT-05 | P2 | T2.05, T2.02 | ☑ |
| 3 | One supply model: Wholesale / FBA / FBN | CAT-06 | P2 | T2.06 | ☑ |
| 3 | Submit business/contact details → admin dashboard | CAT-07 | P2 | T2.06, T2.07 | ☑ |
| 3 | Admin product management (all fields) | CAT-08 | P2 | T2.02, T2.12 | ◐ |
| 3 | Prices indicative | CAT-09 | P2 | T2.04 | ☑ |
| 4 | Request eligible products for FBA/FBN | MKT-01 | P2 | T2.08 | ☑ |
| 4 | Form: marketplace, destination, SKU, qty, prep | MKT-02 | P2 | T2.08 | ☑ |
| 4 | Admin quotation before confirmation | MKT-03 | P2 | T2.09, T2.10 | ☐ |
| 4 | Subject to Amazon/Noon rules | MKT-04 | P1 | T1.08 | ☑ |
| 5 | China sourcing + logistics to UAE/KSA | CHN-01 | P1 | T1.09 | ☑ |
| 5 | China form fields (cartons, dims, weight, method…) | CHN-02 | P1 | T1.09 | ☑ |
| 5 | Itemised quotation lines (7 types) | CHN-03 | P2 | T2.09 | ☐ |
| 5 | Don't promise customs/insurance/door-to-door unless available | CHN-04 | P1 | T1.09, T1.17 | ☑ |
| 6 | 3PL service info + configurable rates (10 services) | TPL-01 | P1 / P4 | T1.10, T4.01 | ◐ |
| 6 | Pricing units (7) | TPL-02 | P4 | T4.01 | ☐ |
| 6 | Min charges, conditions, country rates, tiers, effective dates | TPL-03 | P4 | T4.01 | ☐ |
| 6 | Inbound, SKU/qty, movements, storage, pick/pack, dispatch records | TPL-04 | P3 | T3.09 | ☐ |
| 6 | Show only approved/published rates; custom → quote | TPL-05 | P4 | T4.02 | ◐ |
| 7 | VA services list | VA-01 | P1 | T1.10 | ☑ |
| 7 | Monthly / per-listing / custom project | VA-02 | P1 | T1.10 | ☑ |
| 7 | Admin manages descriptions, inclusions, prices, FAQs | VA-03 | P1 | T1.04, T1.10 | ☐ |
| 8 | Amazon PL scope | PL-01 | P1 | T1.10 | ☑ |
| 8 | Noon PL & Brand Support scope | PL-02 | P1 | T1.10 | ☑ |
| 8 | No guarantees of registry/approval/outcomes | PL-03 | P1 | T1.10, T1.17 | ☑ |
| 9 | Customer profile fields | CUST-01 | P3 | T3.01 | ☐ |
| 9 | Quotations, service requests, history, internal notes | CUST-02 | P3 | T3.02 | ☐ |
| 9 | Ledger debits/credits, invoices, payments, balances | LED-01, LED-06 | P3 | T3.04 | ☐ |
| 9 | Downloadable/shareable statements | LED-02 | P3 | T3.05 | ☐ |
| 9 | Auto ledger credit on payment | LED-03 | P3 | T3.07 | ☐ |
| 9 | RBAC: own records only | LED-04 | P3 | T3.08 | ☐ |
| 9 | Not a banking service | LED-05 | P3 | T3.05 | ☐ |
| 10 | Third-party gateway for approved quotes/invoices | PAY-01 | P3 | T3.06 | ☐ |
| 10 | Currencies & methods per gateway | PAY-02 | P3 | T3.06 | ☐ |
| 10 | Admin issues payment link | PAY-03 | P3 | T3.06 | ☐ |
| 10 | Full or partial/advance | PAY-04 | P3 | T3.06 | ☐ |
| 10 | Pending / Paid / Failed / Refunded | PAY-05 | P3 | T3.06 | ☐ |
| 10 | Confirmation, receipt, update invoice & ledger after verified payment | PAY-06 | P3 | T3.07 | ☐ |
| 10 | Admin payment dashboard fields | PAY-07 | P3 | T3.10 | ☐ |
| 10 | No raw card storage | PAY-08 | P3 | T3.06 | ☐ |
| 10 | Gateway approval dependency; fees with provider | PAY-09 | P3 | T3.06, Q-01/Q-02 | ☐ |
| 11 | AI answers on all listed topics | AI-01 | P1 / P4 | T1.12 ✅, T4.04 | ◐ |
| 11 | Admin FAQ library | AI-02 | P1 / P4 | T1.04, T4.03 | ☐ |
| 11 | Pricing/rate-card DB | AI-03 | P4 | T4.01 | ☐ |
| 11 | Example 3PL rate items | AI-04 | P4 | T4.01 | ☐ |
| 11 | Other rate cards (China, VA, listing, PL) | AI-05 | P4 | T4.01 | ☐ |
| 11 | Only approved data; never invent | AI-06 | P1 | T1.12 ✅, T1.13, T4.05 | ◐ |
| 11 | Unknown/custom → collect details → human | AI-07 | P1 | T1.12 ✅ | ☑ |
| 11 | Lead capture → dashboard/email/CRM | AI-08 | P1 / P4 | T1.12, T4.07 | ◐ |
| 11 | Human handoff / WhatsApp | AI-09 | P1 | T1.11, T1.12 | ☑ |
| 12 | Admin manages everything listed | ADM-01 | P1–P4 | per phase | ☐ |
| 12 | RFQ statuses (5) | ADM-02 | P2 | T2.07 | ◐ |
| 12 | Notify on RFQs, enquiries, leads, payments | ADM-03 | P1 / P4 | T1.14, T4.06 | ◐ |
| 12 | Email and/or WhatsApp notifications | ADM-04 | P1 / P4 | T1.14, T4.06 | ◐ |
| 13 | Secure admin & customer login, RBAC | SEC-01, SEC-02 | P1 / P3 | T0.05, T3.08 | ☐ |
| 13 | SSL, backups, privacy | SEC-03–05 | P1 | T1.19, T5.03 | ☐ |
| 13 | SEO, analytics, CMS | TECH-01–03 | P1 | T1.01 ✅, T1.15, T1.16, T0.04 | ◐ |
| 13 | Basic reports (7) | RPT-01 | P4 | T4.08 | ☐ |
| 13 | Integrations scoped with fees & APIs | INT-01 | all | T0.07 | ☐ |
| 14 | Four development phases | — | — | 04-ROADMAP.md | ☐ |
| 15 | Shopify excluded | OUT-01 | — | CLAUDE.md | ☑ |
| 15 | Only 3 supply models; no single-order fulfilment | OUT-02 | — | CLAUDE.md, T2.06 | ☑ |
| 15 | No public cart checkout | OUT-03 | — | CLAUDE.md | ☑ |
| 15 | Real prices/rates supplied by client | OUT-04 | — | seed placeholders T0.09 | ☑ |
| 15 | Gateway dependencies separate | OUT-05 | — | Q-01/Q-02 | ☐ |
| 15 | Custom integrations, Arabic translation, mobile apps quoted separately | OUT-06 | — | CLAUDE.md | ☐ |
| 16 | Settlement bank account & name vs trade licence | Q-01 | before P3 | — | ☐ |
| 16 | Which gateway | Q-02 | before P3 | — | ☐ |
| 16 | Which services & rate units/prices to publish | Q-03 | before P4 | — | ☐ |
| 16 | Customer login at launch or admin-managed | Q-04 | before P3 | — | ☐ |
| 16 | Email / WhatsApp / CRM recipients | Q-05 | before P1 go-live | — | ☐ |
