# 01 — Product Requirements Document (PRD)

**Product:** BinShahid Trading B2B Website & Customer Platform
**Domain:** binshahidtrading.com
**Markets:** UAE (AED) and KSA (SAR) **only**
**Language:** English at launch; Arabic (RTL) in a later phase

Each requirement has an ID, the phase it ships in (P1–P4, from PDF §14) and acceptance criteria (AC).
`MUST` = in the PDF. `SHOULD` = implied/gap item from `00-SCOPE-ANALYSIS.md` §5.

---

## 1. Pages & portfolio (PDF §1)

| ID | Pri | Phase | Requirement | Acceptance criteria |
|---|---|---|---|---|
| PAGE-01 | MUST | P1 | About Us: company profile, founder/company introduction, business capabilities | CMS-editable page; founder section with photo/bio; capabilities list |
| PAGE-02 | MUST | P1 | Contact information + Contact / Request a Quote page | Address, email, phone, WhatsApp click-to-chat, map (optional), general quote form |
| PAGE-03 | MUST | P1 | Dedicated service pages with description, process steps and enquiry form | Each service page has hero, description, numbered process steps, FAQs block, service-specific enquiry form |
| PAGE-04 | MUST | P1 | Responsive desktop / tablet / mobile | Passes visual check at 375px, 768px, 1280px; Lighthouse mobile ≥ 90 performance & accessibility |
| PAGE-05 | MUST | P1 | English launch; Arabic later | All strings via i18n; layout uses logical CSS (start/end) so `dir="rtl"` works; CMS localization enabled with `en` only |
| PAGE-06 | MUST | P1 | Main navigation, exactly: Home, About Us, Wholesale Products, Amazon FBA, Noon FBN, China Sourcing & Logistics, 3PL, Virtual Assistant, Amazon Private Label, Noon Private Label & Brand Support, Contact / Request a Quote | Nav labels match exactly; mobile menu; grouped "Services" dropdown allowed on small screens but labels unchanged |
| PAGE-07 | SHOULD | P1 | Legal pages: Terms, Privacy, Cookies, Payment & Refund terms | Linked in footer; CMS-editable |
| PAGE-08 | SHOULD | P1 | Home page | Hero, services grid (9 tiles: Wholesale Products, the 7 service pages, and Contact / Request a Quote), country selector CTA, how-it-works, trust/capabilities, WhatsApp CTA, enquiry CTA |

## 2. Markets & country settings (PDF §2)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| CTRY-01 | MUST | P1 | Serve UAE and KSA only; never use "GCC" as a market label | Content lint test fails build if "GCC" appears in UI strings/seed content |
| CTRY-02 | MUST | P2 | Country selector (UAE / KSA) controls product availability, MOQ, pricing, currency | Selection persisted (cookie) and visible in header; switching updates catalogue & prices instantly |
| CTRY-03 | MUST | P2 | Default currencies AED (UAE), SAR (KSA) | Prices formatted `AED 1,250.00` / `SAR 1,250.00` |
| CTRY-04 | MUST | P2 | Admin configures country-specific availability, prices, MOQs and service rates | Per-product per-country record; per-rate country field |

## 3. Wholesale catalogue & RFQ (PDF §3)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| CAT-01 | MUST | P2 | Customer selects country before browsing; only products available in that country shown | Catalogue route shows country gate if no country set; query filters by availability |
| CAT-02 | MUST | P2 | Product page: images, name, description/specifications, SKU, availability, MOQ, country price where enabled | Price hidden when `showPrice=false` for that country, replaced by "Price on request" |
| CAT-03 | MUST | P2 | Enter quantities for one or many products, add to RFQ basket | Basket persists across pages (local + server); edit/remove lines |
| CAT-04 | MUST | P2 | Validate MOQ | Cannot submit a line below MOQ; clear inline error |
| CAT-05 | MUST | P2 | Quantity-based price tiers | Tier table on product page; basket shows tier unit price |
| CAT-06 | MUST | P2 | One supply model per request: Wholesale Supply, Amazon FBA or Noon FBN | Required radio; only these 3 values exist |
| CAT-07 | MUST | P2 | Submit business/contact details; RFQ routed to admin/sales dashboard | RFQ created with status New; notification sent; confirmation page + email with reference no. |
| CAT-08 | MUST | P2 | Admin: create, edit, categorise, publish/unpublish products; manage images, SKUs, stock, country availability, MOQ, pricing | All fields editable in admin; unpublished never visible publicly; CSV import (SHOULD) |
| CAT-09 | MUST | P2 | Prices indicative, subject to confirmation in final quotation | Disclaimer shown on product pages, basket and RFQ confirmation |
| CAT-10 | SHOULD | P2 | Category browsing, search, filters | Category pages; text search by name/SKU |

## 4. Service request forms (PDF §4, §5, §7, §8, §6)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| MKT-01 | MUST | P2 | Request eligible products for Amazon FBA or Noon FBN | Products have `fbaEligible` / `fbnEligible` flags; request form lists only eligible ones |
| MKT-02 | MUST | P2 | FBA/FBN form fields: marketplace, destination country, product/SKU, quantities, preparation requirements | All fields present and validated; prep requirements = checkboxes (labelling, FNSKU, polybag, bundling, other) + notes |
| MKT-03 | MUST | P2 | Admin reviews and issues quotation before work/supply confirmed | Request follows RFQ statuses; no auto-confirmation |
| MKT-04 | MUST | P1 | Disclaimer: marketplace requirements, approvals and acceptance subject to Amazon/Noon rules | Shown on FBA/FBN pages and forms |
| CHN-01 | MUST | P1 | Request China product/supplier sourcing and logistics to UAE or KSA | Form on China page |
| CHN-02 | MUST | P1 | Fields: product type, supplier/origin city (if known), destination country/city/warehouse/port, cartons, dimensions, gross weight, preferred shipping method | All present; shipping method = Sea / Air / Express courier / Not sure |
| CHN-03 | MUST | P2 | Quotation can itemise: product cost, China local charges, freight, optional insurance, destination charges, duties/taxes, final delivery | Quotation line type enum includes all 7; optional lines can be excluded |
| CHN-04 | MUST | P1 | Only advertise services actually provided; don't promise customs brokerage, insurance or door-to-door unless available | Admin feature flags `offersCustomsBrokerage`, `offersInsurance`, `offersDoorToDoor` (default **off**) control copy and form options |
| VA-04 | SHOULD | P1 | VA enquiry form | Fields: marketplace(s), services needed, no. of SKUs/listings, preferred package, notes |
| PL-04 | SHOULD | P1 | Private label enquiry forms (Amazon / Noon) | Fields: product idea/category, target marketplace & country, budget range, stage, notes |
| TPL-06 | SHOULD | P1 | 3PL enquiry form | Fields: country, products/SKUs, monthly volume (units/cartons/pallets), services needed, start date |
| FORM-01 | SHOULD | P1 | All forms: common contact block (name, company, country UAE/KSA, email, phone/WhatsApp), consent checkbox, Turnstile, optional file upload | Spam-protected; files ≤10 MB, PDF/JPG/PNG/XLSX only |

## 5. 3PL services & operations (PDF §6)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| TPL-01 | MUST | P1 (info) / P4 (rates) | Service info + configurable rates for: warehousing, storage, inbound receiving, inventory handling, pick and pack, dispatch coordination, labelling, barcode/FNSKU labelling, bundling/kitting, repacking | All 10 services seeded as service items |
| TPL-02 | MUST | P4 | Pricing units: per unit, per order, per carton, per pallet, per CBM, per shipment, per month | Enum with exactly these (+ combinations like "per pallet per month" via unit + period) |
| TPL-03 | MUST | P4 | Admin sets minimum charges, service conditions, country rates, quantity tiers, effective dates | Rate shows publicly only if published and today within effective range |
| TPL-04 | MUST | P3 | Admin records inbound receipts, SKU/quantity, stock movements, storage records, pick/pack activity, dispatch references | Per-customer records; stock on hand computed from movements |
| TPL-05 | MUST | P4 | Public site shows only approved services and published rates; custom needs → quotation request | Unpublished rates never in API responses; "Request custom quote" CTA |

## 6. Virtual Assistant & Private Label (PDF §7, §8)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| VA-01 | MUST | P1 | Services: Amazon & Noon account support, listing creation & optimisation, SEO content, catalogue management, store operations, customer/order support | Listed on VA page |
| VA-02 | MUST | P1 | Offer as monthly packages, per-listing fees or custom projects | Package cards (CMS) |
| VA-03 | MUST | P1 | Admin manages descriptions, package inclusions, prices, FAQs | Editable in CMS |
| PL-01 | MUST | P1 | Amazon PL: product research, supplier coordination, brand positioning, listing content, packaging coordination, launch preparation as agreed | Content on page |
| PL-02 | MUST | P1 | Noon PL & Brand Support: listing preparation, brand presentation, catalogue content, packaging/label coordination, guidance on Noon brand requirements | Content on page |
| PL-03 | MUST | P1 | No guarantee of brand registry, listing approval or launch outcomes | Disclaimer on both PL pages; content lint for "guarantee" |

## 7. Customers, ledger & accounts (PDF §9)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| CUST-01 | MUST | P3 | Profile: business name, contact person, country, email, phone/WhatsApp, billing & shipping details | Fields + validation |
| CUST-02 | MUST | P3 | Store quotations, service requests, transaction history, internal admin notes | Customer detail page with tabs; notes never visible to customer |
| LED-01 | MUST | P3 | Customer-wise ledger: dated debit/credit entries, invoices, payments, outstanding balance | Running balance per currency; invoice = debit, payment = credit |
| LED-02 | MUST | P3 | Downloadable/shareable statements & transaction histories | PDF + CSV for date range; expiring share link |
| LED-03 | MUST | P3 | Successful online payment auto-creates ledger credit | Created by verified webhook, idempotent (no duplicates on retries) |
| LED-04 | MUST | P3 | RBAC: customers see only own records; admins manage records & adjustments | Access tests prove customer A can't read customer B |
| LED-05 | MUST | P3 | Ledger is record-keeping/reconciliation, not banking | Disclaimer on statements & portal |
| LED-06 | SHOULD | P3 | Append-only ledger; corrections via adjustment entries with reason & actor; balances per currency | No update/delete on entries |
| INV-01 | SHOULD | P3 | Quotation → Invoice: sequential numbering per country, VAT per country (configurable), due date, statuses Draft/Issued/Partially Paid/Paid/Void, PDF | Gap G-02/G-03 |

## 8. Payments (PDF §10)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| PAY-01 | MUST | P3 | Third-party gateway for paying approved quotations/invoices | No payment possible for unapproved/draft docs |
| PAY-02 | MUST | P3 | Currencies & methods per gateway + merchant account | Config-driven allowed currencies/methods |
| PAY-03 | MUST | P3 | Admin issues payment link/request for an approved quotation/invoice | Button "Create payment link" → copy/send via email/WhatsApp |
| PAY-04 | MUST | P3 | Full or agreed advance/partial payment where configured | Admin sets amount or % per link; invoice → Partially Paid |
| PAY-05 | MUST | P3 | Statuses: Pending, Paid, Failed, Refunded | Exact enum |
| PAY-06 | MUST | P3 | Confirmation + receipt; update invoice & ledger after **verified** success | Webhook signature verified; receipt PDF + email |
| PAY-07 | MUST | P3 | Admin view: transaction ref, amount, currency, date, customer, invoice, status | Filterable table + CSV export |
| PAY-08 | MUST | P3 | No raw card details stored | Hosted payment page / redirect only; no card fields in our DOM |
| PAY-09 | MUST | P3 | Gateway depends on licence/bank/underwriting; fees confirmed with provider | Provider adapter interface + `mock` provider; live provider chosen after Q-01/Q-02 |

## 9. AI assistant, FAQs & rate cards (PDF §11)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| AI-01 | MUST | P1 (FAQ) / P4 (pricing) | Answer questions on services, product availability, wholesale process, MOQ, FBA, FBN, China sourcing/logistics, 3PL, VA, private label | Chat widget on all pages |
| AI-02 | MUST | P1 basic / P4 full | Admin FAQ library: add, edit, publish, unpublish questions & approved answers | Only published FAQs reachable by AI |
| AI-03 | MUST | P4 | Rate-card DB: service, country, currency, pricing unit, minimum charge, quantity tier, conditions | Same model as TPL-03 |
| AI-04 | MUST | P4 | Seed example 3PL items: storage per pallet/CBM/month, inbound receiving per carton/shipment, labelling per unit, FNSKU/barcode per unit, bundling/kitting per set, repacking per unit, pick & pack per order | Seeded **unpublished** with placeholder prices |
| AI-05 | MUST | P4 | Other rate cards: China sourcing/logistics, Amazon/Noon VA packages, listing fees, private-label project fees | Rate-card categories |
| AI-06 | MUST | P1 | Use only approved current FAQ & pricing data; never invent rates, stock, customs charges, timelines, approvals, availability | Eval suite (see `05-AI-ASSISTANT-SPEC.md`) passes 100% on "must refuse" cases |
| AI-07 | MUST | P1 | If price not configured / unusual / custom → collect details and refer to human team | Lead created with transcript |
| AI-08 | MUST | P1 | Collect name, company, country, email/WhatsApp, service, quantity, shipment/product details → admin dashboard / email / CRM | Lead record + notification |
| AI-09 | MUST | P1 | Human handoff / WhatsApp alternative | WhatsApp button always visible in widget |
| AI-10 | SHOULD | P1 | Cost & abuse controls: rate limits, monthly budget cap, transcripts stored, PII-aware | Config values in admin settings |

## 10. Admin & notifications (PDF §12)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| ADM-01 | MUST | P1→P4 | Manage content, services, FAQs, rate cards, products, country settings, stock, MOQ, customers, ledger, invoices, payment status, RFQs | Each available by its phase |
| ADM-02 | MUST | P2 | RFQ statuses: New, Under Review, Quotation Sent, Accepted, Closed | Exact enum; status history with timestamps & actor |
| ADM-03 | MUST | P1 (email) / P4 (full) | Notify admin/sales of new RFQs, service enquiries, chatbot leads, payment updates | Configurable recipients per event |
| ADM-04 | MUST | P1 email / P4 WhatsApp | Email and/or WhatsApp notifications | Email via provider; WhatsApp via Business API adapter |
| ADM-05 | SHOULD | P1 | Audit log of admin actions | Who/what/when for prices, statuses, ledger |

## 11. Security, reporting, technical (PDF §13)

| ID | Pri | Phase | Requirement | AC |
|---|---|---|---|---|
| SEC-01 | MUST | P1 admin / P3 customer | Secure admin & customer login | Hashed passwords, rate-limited login, optional 2FA for admins, secure cookies |
| SEC-02 | MUST | P1 | Role-based permissions | Roles in `00-SCOPE-ANALYSIS.md` §3 |
| SEC-03 | MUST | P1 | SSL | HTTPS only, HSTS |
| SEC-04 | MUST | P1 | Routine backups | Daily DB backup + media backup; restore tested |
| SEC-05 | MUST | P1 | Privacy-conscious handling | Privacy policy, consent, minimal PII in logs, data retention |
| TECH-01 | MUST | P1 | SEO-friendly structure | Metadata, sitemap.xml, robots.txt, schema.org Organization/Service/Product, clean URLs |
| TECH-02 | MUST | P1 | Analytics | GA4 or Plausible + Search Console; form-submit events |
| TECH-03 | MUST | P1 | CMS | Pages/services/FAQs editable without code |
| RPT-01 | MUST | P4 | Reports: RFQs, customers, service enquiries, sales quotations, ledger balances, 3PL activity, payments | Date filters + CSV export |
| INT-01 | MUST | all | Integrations (gateway, WhatsApp, CRM, email) scoped with provider fees & API needs | Each behind an adapter; `docs/INTEGRATIONS.md` notes fees/keys |

## 12. Out of scope (PDF §15) — DO NOT BUILD

| ID | Exclusion |
|---|---|
| OUT-01 | Shopify services/integration |
| OUT-02 | Supply models other than Wholesale Supply, Amazon FBA, Noon FBN; **no direct single-order fulfilment** |
| OUT-03 | Public shopping-cart checkout (payment is for approved quotes/invoices only) |
| OUT-04 | Inventing real prices, rates, MOQs, stock, minimum charges, payment terms — client supplies them; use clearly-marked placeholders |
| OUT-05 | Gateway selection/merchant approval/bank settlement/fees (client dependency) |
| OUT-06 | Arabic translation content, mobile apps, unlisted features — quoted separately (but code stays Arabic-ready) |

## 13. Client decisions required — see `09-OPEN-QUESTIONS.md`
