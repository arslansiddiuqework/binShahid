# 09 — Open Questions & Client Decisions

Claude Code: **do not guess answers to these.** Build around them (adapters, config, placeholders) and stop to ask when a task is blocked. Record answers here and in `DECISIONS.md`.

| ID | Question | Source | Blocks | Default until answered | Answer |
|---|---|---|---|---|---|
| Q-01 | Which UAE bank account and legal account-holder name will be used for gateway settlement? Does it match the trade licence? | PDF §16 | Live payments (P3) | Mock payment provider | |
| Q-02 | Which payment gateway is approved, for which customer countries/currencies (AED, SAR)? | PDF §16 | Live payments (P3) | Adapter interface + mock | |
| Q-03 | Which services and exact rate units/prices are published for UAE and KSA? | PDF §16 | Public rate cards & AI pricing (P4) | Placeholder rates, **unpublished** | |
| Q-04 | Will customers get login access to their ledger/invoices/statements at launch, or admin-managed first? | PDF §16 | Customer portal (P3) | Build portal behind the `customerPortal` feature flag (off; initial value from `CUSTOMER_PORTAL_ENABLED=false`, then managed in admin settings) | |
| Q-05 | Which team email, WhatsApp number and/or CRM receive RFQs, AI leads, payment notifications? | PDF §16 | Notifications (P1+) | Env vars `NOTIFY_EMAILS`, `WHATSAPP_NUMBER` | |
| Q-06 | Which CRM, if any (HubSpot, Zoho, Odoo, none)? | Gap | CRM sync (P4) | Email + dashboard only | |
| Q-07 | VAT registration (UAE TRN / KSA VAT no.) and rates to show on quotations/invoices? | Gap G-03 | Invoices (P3) | Configurable per country: UAE 5%, KSA 15%, toggle off until confirmed | |
| Q-08 | Do invoices issued to KSA/UAE customers need to comply with ZATCA (KSA) / UAE e-invoicing rules, or will invoices be issued from an existing accounting system? | Gap G-03 | Invoices (P3) | Website invoice = "proforma/payment request" until confirmed with accountant | |
| Q-09 | Data retention period for leads, chat transcripts and customer data; privacy-policy owner | Gap G-11 | Launch | 24 months; legal pages marked DRAFT | |
| Q-10 | Should customers see their own 3PL stock/movements in the portal? | Gap G-15 | P3/P4 | Admin-only | |
| Q-11 | Hosting preference & who owns accounts (domain DNS, VPS provider, MongoDB Atlas or self-hosted, managed Redis, email) | Gap | Deploy | Docker on a VPS + MongoDB Atlas + managed Redis, all accounts owned by the client | |
| Q-12 | Brand assets: logo, colours, fonts, photos, founder bio/photo, company address, licence no. | Gap | P1 design/content | Neutral placeholder brand, marked TODO | **Partly answered 1 Dec 2026:** logo, colours, typography and UI rules supplied (ADR-014, T1.31). Still needed: product and team photos, founder bio/photo, company address, licence no. |
| Q-13 | Show stock as numbers or just status? | Gap G-07 | P2 | Status only | |
| Q-14 | Are prices visible to anonymous visitors, or only after login/approval? | Gap (§3 "where enabled") | P2 | Per product/country toggle; default hidden ("Price on request"). New products default to `showPrice=false` | **Answered by the updated scope (PDF §3, §3A, 27 Nov 2026): prices only for registered, logged-in customers. Visitors never see prices.** |
| Q-15 | Which services are actually offered today (customs brokerage, insurance, door-to-door)? | PDF §5 | P1 content | All three **OFF** | |
| Q-16 | Referral partner discount, commission rate (percentage or fixed) and commission period; reward-point earning and redemption rules | PDF §16 | Partner terms (P2), commission (P3), points (P3) | Fields configurable per partner / in settings, **no values set**; commission and points features off until answered | |
| Q-17 | Which Facebook, Instagram and LinkedIn pages; which client videos and screenshots are published (with written consent)? | PDF §16 | Social links, success stories (P1) | Empty links hidden; only `[PLACEHOLDER]` stories, **unpublished** | |
| Q-18 | Success-story videos: embedded (YouTube/Vimeo) or uploaded files ("as agreed")? If uploaded, max size and who hosts them? | PDF §1 | Story video upload (P1) | YouTube/Vimeo embeds + screenshots only | |
| Q-19 | Is "special students" the same customer category as "third-party referred", or a separate one? | PDF §3A | Customer categories (P2) | One category `referred`; admin can assign it with or without a partner | |
| Q-20 | Should the 3PL "Coming Soon" page still collect enquiries (register interest)? | PDF §6 | 3PL page (P1) | No 3PL form; CTAs to Contact / Request a Quote and WhatsApp | |
| Q-21 | Retention period for partner ID documents, and which staff may view them? | PDF §3B | Partner KYC (P2) | Only `super_admin` and `accounts`; encrypted; deleted with the partner account or after Q-09 retention | |
| Q-22 | Add a guides / blog section (e.g. FBA prep mistakes, SABER explained)? Who writes and approves the articles? | Competitor review B1 | New section (not in PRD) | Not built | |
| Q-23 | Offer samples and small test orders for China sourcing? Minimums and fees? | Competitor review B2 | China page / form | Not offered on the site | |
| Q-24 | Publish a response-time promise ("we reply within X hours")? | Competitor review B3 | Contact, forms, emails | No promise shown | |
| Q-25 | Shipment tracking and photo proof before dispatch in the customer portal? | Competitor review B4 | Portal (P3/P4, depends on Q-04) | Not planned | |
| Q-26 | Bring the Arabic version forward from Phase 4? | Competitor review B5 | PAGE-05 | Phase 4 as planned | |
| Q-27 | Brand pages for brands BinShahid Nexus distributes (needs brand agreements)? | Competitor review B6 | Catalogue | Not built | |
