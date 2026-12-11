# 10 — Traceability Matrix (PDF → Requirement → Phase → Task)

Proves **every bullet in the scope PDF** is covered. Claude Code must keep the *Status* column updated (`☐` todo, `◐` in progress, `☑` done & verified).
Task IDs refer to `04-ROADMAP.md`. Rows follow the updated scope `BinShahidNexus_Website_Development_Scope.pdf` (27 Nov 2026).

| PDF § | PDF bullet (paraphrased) | Req ID(s) | Phase | Task(s) | Status |
|---|---|---|---|---|---|
| Objective | Professional B2B site: services, country catalogue, RFQs, pay invoices, AI assistant | All | 1–4 | — | ☐ |
| Objective | Shopify excluded | OUT-01 | — | CLAUDE.md rule | ☑ |
| 1 | Company profile, founder intro, capabilities, contact | PAGE-01, PAGE-02 | P1 | T1.05, T1.06, T1.30 | ◐ |
| 1 | Service pages: description, process steps, enquiry forms | PAGE-03, FORM-01 | P1 | T1.07–T1.10, T1.29 | ◐ |
| 1 | Responsive desktop/tablet/mobile | PAGE-04 | P1 | T1.03, T1.18 | ☑ |
| 1 | English launch, Arabic later | PAGE-05 | P1 / P4 | T0.06, T4.11 | ◐ |
| 1 | Main navigation (7 items, ADR-016) | PAGE-06 | P1 | T1.03 | ☑ |
| 1 | Client Success Stories: videos + screenshots, playable, admin add/edit/publish/unpublish | STORY-01, STORY-02 | P1 | T1.27 | ☑ |
| 1 | Videos embedded (YouTube/Vimeo) or uploaded; written consent; blur sensitive details | STORY-03, STORY-04 | P1 | T1.27, Q-18 | ◐ |
| 1 | Results are examples, not a guarantee | STORY-05 | P1 | T1.27 | ☑ |
| 1 | Social links (Facebook, Instagram, LinkedIn) header/footer/contact, admin-managed | SOC-01 | P1 | T1.26 | ☑ |
| Cover | Brand BinShahid Nexus, binshahidnexus.com | — | P1 | T1.22 | ☑ |
| 2 | UAE & KSA only; no "GCC" label | CTRY-01 | P1 | T0.08, T1.17 | ☑ |
| 2 | Country selector drives availability, MOQ, pricing, currency | CTRY-02 | P2 | T2.01 | ☑ |
| 2 | AED for UAE, SAR for KSA | CTRY-03 | P2 | T2.01 | ☑ |
| 2 | Admin config of country availability, prices, MOQs, service rates | CTRY-04 | P2 / P4 | T2.02, T4.01 | ☐ |
| 3 | Select country before browsing; only available products | CAT-01 | P2 | T2.03 | ☑ |
| 3 | Product page fields; price only for logged-in customers; visitors get Quote/WhatsApp/AI | CAT-02 | P1 / P2 | T2.04, T1.23, T2.14 | ◐ |
| 3 | Quantities for multiple products → RFQ basket | CAT-03 | P2 | T2.05 | ◐ |
| 3 | MOQ validation; quantity price tiers | CAT-04, CAT-05 | P2 | T2.05, T2.02 | ☑ |
| 3 | One supply model: Wholesale / FBA / FBN | CAT-06 | P2 | T2.06 | ☑ |
| 3 | Submit business/contact details → admin dashboard | CAT-07 | P2 | T2.06, T2.07 | ☑ |
| 3 | Admin product management (all fields) | CAT-08 | P2 | T2.02, T2.12 | ◐ |
| 3 | Prices indicative | CAT-09 | P2 | T2.04 | ☑ |
| 3A | Customer register/login; prices after login | CUST-03 | P2 | T2.14 | ☑ |
| 3A | Direct customers: standard price, no discount, can use points | PRC-01 | P2 | T2.15 | ☐ |
| 3A | Special student / referred: admin category + discount % or special price | PRC-02 | P2 | T2.15, Q-19 | ☐ |
| 3A | Reward points: view after login, redeem on approved quotations/invoices | PTS-01..03 | P3 | T3.13, Q-16 | ☐ |
| 3A | Special offers with dates/days, auto-expire | OFR-01, OFR-02 | P2 | T2.16 | ☐ |
| 3A | Discounts/points/offers confirmed in final quotation only | PRC-03 | all | T2.09, T2.15, T2.16, T3.13 | ☐ |
| 3B | Admin creates partners; partner login; unique code/link | REF-01 | P2 | T2.17, T2.18 | ☐ |
| 3B | Partner onboarding fields + card front/back; manual verification | REF-02, REF-03 | P2 | T2.17 | ☐ |
| 3B | One ID = one partner; approval; re-verify on expiry; suspend | REF-04, REF-05 | P2 | T2.17 | ☐ |
| 3B | Payout name match; ID data encrypted, restricted, consented | REF-06 | P2 | T2.17, Q-21 | ☐ |
| 3B | Partner registers clients → activation email → linked, partner discount | REF-07, REF-08 | P2 | T2.18 | ☐ |
| 3B | Referral link / code at registration | REF-09 | P2 | T2.18 | ☐ |
| 3B | One partner per client; admin-only change; no self-referral | REF-10 | P2 | T2.18 | ☐ |
| 3B | Partner sees client status (Pending/Confirmed) and orders | REF-11 | P2 | T2.19 | ☐ |
| 3B | Admin sets discount, commission, period, conditions; notified of registrations/confirmations | REF-12 | P2 | T2.20, Q-16 | ☐ |
| 3B | Commission only on paid approved invoices; reversed on refund | COM-01, COM-02 | P3 | T3.14 | ☐ |
| 3B | Commission ledger Pending/Approved/Paid, statements, reports; manual payouts | COM-03, COM-04 | P3 | T3.14, T3.15 | ☐ |
| 3B | Automated eKYC later (optional) | COM-05, OUT-08 | P4 | T4.13 | ☐ |
| 4 | Request eligible products for FBA/FBN | MKT-01 | P2 | T2.08 | ☑ |
| 4 | Form: marketplace, destination, SKU, qty, prep | MKT-02 | P2 | T2.08 | ☑ |
| 4 | Admin quotation before confirmation | MKT-03 | P2 | T2.09, T2.10 | ☐ |
| 4 | Subject to Amazon/Noon rules | MKT-04 | P1 | T1.08 | ☑ |
| 5 | China sourcing + logistics to UAE/KSA | CHN-01 | P1 | T1.09, T1.29 | ☑ |
| 5 | China form fields (cartons, dims, weight, method…) | CHN-02 | P1 | T1.09 | ☑ |
| 5 | Itemised quotation lines (7 types) | CHN-03 | P2 | T2.09 | ☐ |
| 5 | Don't promise customs/insurance/door-to-door unless available | CHN-04 | P1 | T1.09, T1.17, T1.29 | ☑ |
| 6 | Phase 1: 3PL page "Coming Soon" | PAGE-09 | P1 | T1.24 | ☑ |
| 6 | 3PL service info + configurable rates (10 services) | TPL-01 | P2 | T2.21 | ☐ |
| 6 | Pricing units (7) | TPL-02 | P2 | T2.21 | ☐ |
| 6 | Min charges, conditions, country rates, tiers, effective dates | TPL-03 | P2 | T2.21 | ☐ |
| 6 | Inbound, SKU/qty, movements, storage, pick/pack, dispatch records | TPL-04 | P2 | T2.22 | ☐ |
| 6 | Show only approved/published rates; custom → quote | TPL-05 | P2 | T2.21 | ☐ |
| 7 | VA services list | VA-01 | P1 | T1.10 | ☑ |
| 7 | Three packages Basic / Standard / Premium; custom → quote | VA-02 | P1 | T1.25 | ☑ |
| 7 | Admin manages descriptions, inclusions, prices, FAQs | VA-03 | P1 | T1.04, T1.10, T1.25 | ☑ |
| 8 | Amazon PL scope | PL-01 | P1 | T1.10 | removed (ADR-016) |
| 8 | Noon PL & Brand Support scope | PL-02 | P1 | T1.10 | removed (ADR-016) |
| 8 | No guarantees of registry/approval/outcomes | PL-03 | P1 | T1.10, T1.17 | removed (ADR-016) |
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
| 11 | Admin FAQ library | AI-02 | P1 / P4 | T1.04 ✅, T4.03 | ◐ |
| 11 | Pricing/rate-card DB | AI-03 | P4 | T4.01 | ☐ |
| 11 | Example 3PL rate items | AI-04 | P2 | T2.21 | ☐ |
| 11 | Other rate cards (China, VA, listing, PL) | AI-05 | P4 | T4.01 | ☐ |
| 11 | Only approved data; never invent | AI-06 | P1 | T1.12 ✅, T1.13, T4.05 | ◐ |
| 11 | Unknown/custom → collect details → human | AI-07 | P1 | T1.12 ✅ | ☑ |
| 11 | Lead capture → dashboard/email/CRM | AI-08 | P1 / P4 | T1.12, T4.07 | ◐ |
| 11 | Human handoff / WhatsApp | AI-09 | P1 | T1.11, T1.12 | ☑ |
| 11 | Never disclose wholesale prices to visitors; invite to register/quote | AI-11 | P1 | T1.23 | ◐ |
| 12 | Admin manages everything listed | ADM-01 | P1–P4 | per phase | ☐ |
| 12 | RFQ statuses (5) | ADM-02 | P2 | T2.07 | ◐ |
| 12 | Notify on RFQs, enquiries, leads, payments | ADM-03 | P1 / P4 | T1.14, T4.06 | ◐ |
| 12 | Email and/or WhatsApp notifications | ADM-04 | P1 / P4 | T1.14, T4.06 | ◐ |
| 13 | Secure admin & customer login, RBAC | SEC-01, SEC-02 | P1 / P2 | T0.05, T2.14, T2.17 | ☐ |
| 13 | SSL, backups, privacy | SEC-03–05 | P1 | T1.19 ✅ (HTTPS/HSTS, headers, consent), T5.03 (backups) | ◐ |
| 13 | SEO, analytics, CMS | TECH-01–03 | P1 | T1.01 ✅, T1.15 ✅, T1.16 ✅, T0.04 ✅ | ☑ |
| 13 | Basic reports (incl. referral partners, commissions) | RPT-01 | P3 / P4 | T3.15, T4.08 | ☐ |
| 13 | Integrations scoped with fees & APIs | INT-01 | all | T0.07 | ☐ |
| 14 | Four development phases | — | — | 04-ROADMAP.md | ☐ |
| 15 | Shopify excluded | OUT-01 | — | CLAUDE.md | ☑ |
| 15 | Only 3 supply models; no single-order fulfilment | OUT-02 | — | CLAUDE.md, T2.06 | ☑ |
| 15 | No public cart checkout | OUT-03 | — | CLAUDE.md | ☑ |
| 15 | Real prices/rates supplied by client | OUT-04 | — | seed placeholders T0.09 | ☑ |
| 15 | Gateway dependencies separate | OUT-05 | — | Q-01/Q-02 | ☐ |
| 15 | Manual partner payouts; eKYC optional | OUT-07, OUT-08 | — | T3.14, T4.13 | ☐ |
| 15 | Custom integrations, Arabic translation, mobile apps quoted separately | OUT-06 | — | CLAUDE.md | ☐ |
| 16 | Settlement bank account & name vs trade licence | Q-01 | before P3 | — | ☐ |
| 16 | Which gateway | Q-02 | before P3 | — | ☐ |
| 16 | Which services & rate units/prices to publish | Q-03 | before P4 | — | ☐ |
| 16 | Customer login at launch or admin-managed | Q-04 | before P3 | — | ☐ |
| 16 | Email / WhatsApp / CRM recipients | Q-05 | before P1 go-live | — | ☐ |
| 16 | Partner discount/commission/period; points rules | Q-16 | before P2/P3 | — | ☐ |
| 16 | Social pages; client videos/screenshots with consent | Q-17 | before P1 go-live | — | ☐ |
