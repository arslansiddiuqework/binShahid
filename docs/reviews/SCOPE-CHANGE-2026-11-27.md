# Scope change review — 27 Nov 2026

New source: `docs/source/BinShahidNexus_Website_Development_Scope.pdf` (6 pages, 16 sections). It replaces `BinShahid_Trading_Website_Scope_UAE_KSA.pdf` (kept for history).

## What changed

| # | PDF § | Change | Old | New | Impact on built work |
|---|---|---|---|---|---|
| 1 | Cover | Brand and domain | BinShahid Trading, binshahidtrading.com | **BinShahid Nexus, binshahidnexus.com** | Renamed in code, seed, env example, docs (T1.22). Dev DB settings keep the old name until edited in admin (seed never overwrites) |
| 2 | §1 | **Client Success Stories**: videos (embed or upload) + screenshots, playable on the page, admin add/edit/publish/unpublish, written consent, blur sensitive details, "not a guarantee" note | — | New, Phase 1 | New module (T1.27, STORY-01..05) |
| 3 | §1 | **Social links** Facebook, Instagram, LinkedIn in header/footer and Contact page, admin-managed | Social links were a settings field only | Shown on site, Phase 1 | T1.26, SOC-01 |
| 4 | §3, §11 | **Prices only for registered, logged-in customers.** Visitors see Get a Quote, WhatsApp and AI chat instead; the chatbot must not disclose wholesale prices to visitors | Per product/country `showPrice` toggle, could be public (Q-14) | Login-only. Answers Q-14 | Public API must never return prices; product page, basket and AI changed (T1.23, CAT-02, AI-11) |
| 5 | §3A | **Customer registration/login** for wholesale customers | Phase 3, behind `customerPortal` flag | **Phase 2** (price visibility) | Customer auth moves to Phase 2 (T2.14) |
| 6 | §3A | **Customer categories**: direct (standard price, no discount) vs special student / referred (discount % or special price set by admin) | — | Phase 2 | New (T2.15, PRC-01..02) |
| 7 | §3A | **Reward points**: per customer, visible after login, redeemed against approved quotations/invoices by admin rules | — | Phase 3 | New (T3.13, PTS-01..03) |
| 8 | §3A | **Special offers**: per item, offer price/discount, start/end date or specific days, auto-expire | — | Phase 2 | New (T2.16, OFR-01..02) |
| 9 | §3A | Discounts, points and offers confirmed in the final quotation, never applied without admin approval | — | All phases | Quotation lines show them; nothing auto-applies (PRC-03) |
| 10 | §3B | **Referral partner programme**: partner login, unique code/link, manual identity verification (ID type, number, expiry, nationality, card front/back), one ID = one partner, admin approval, re-verify on expiry, suspend, payout name must match, ID data encrypted + restricted + consented | — | Phase 2 (registration, clients, discounts); Phase 3 (commission ledger); Phase 4 optional (advanced dashboard, automated eKYC) | New module (T2.17–T2.20, T3.14–T3.15, REF-01..12, COM-01..05) |
| 11 | §3B | Partners register clients → activation email → client sets password → linked to partner; or client registers with a partner code/link. One partner per client, only admin changes it, self-referral blocked. Partners see client status (Pending/Confirmed) and orders | — | Phase 2 | New |
| 12 | §3B | Commission (percentage or fixed, period, conditions) only on approved invoices with verified payment; reversed on refund; ledger Pending/Approved/Paid; manual payouts recorded only | — | Phase 3 | New, uses the payment webhook |
| 13 | §6 | **3PL page shows "Coming Soon" in Phase 1**; all 3PL (services, rate card, operations records) is **Phase 2** | Info P1, ops P3, rates P4 | Coming Soon P1, everything else P2 | 3PL page changed (T1.24); T3.09 and the 3PL part of T4.01/T4.02 move to Phase 2 |
| 14 | §7 | **VA packages: exactly Basic, Standard, Premium** with inclusions, monthly price, conditions; anything else → custom quote | Monthly packages, per-listing fees or custom projects | 3 named packages | VA content and package model (T1.25, VA-02) |
| 15 | §12 | Admin also manages stories, social links, partners, discounts, points, offers, commissions | — | — | ADM-01 extended |
| 16 | §13 | Reports add referral partners and commissions; secure customer login | — | — | RPT-01 extended |
| 17 | §14 | Phase table rewritten (see above) | — | — | Roadmap re-phased |
| 18 | §15 | Manual partner payouts only; automated eKYC optional and quoted separately | — | — | OUT-07, OUT-08 |
| 19 | §16 | New client questions: partner discount/commission/period, points rules, social pages, client videos/screenshots | — | — | Q-16, Q-17 |

Unchanged: UAE/KSA only and no "GCC", three supply models, no public cart, indicative prices, FBA/FBN and China forms, ledger and payment rules, RFQ and payment statuses, AI grounding and handoff, Shopify excluded.

## Built work that conflicted and was fixed
- Placeholder products with `showPrice=true` showed prices to everyone, which broke rule 4. Fixed in T1.23: the public API strips prices and the site shows Get a Quote, WhatsApp and the assistant.
- The full 3PL page and form went against "Coming Soon" (T1.24).
- VA packages used the old pricing models (T1.25).

## Assumptions (safe defaults, see `09-OPEN-QUESTIONS.md`)
- "Special students / third-party referred customers" is one customer category (`referred`); admin can assign it with or without a partner (Q-19).
- Success-story videos: YouTube/Vimeo embeds and screenshots at launch; uploaded video files wait for Q-18.
- 3PL Coming Soon page has no 3PL form; visitors are sent to Contact / Request a Quote and WhatsApp (Q-20).
- Partner ID documents: only `super_admin` and `accounts` can view them; stored encrypted; retention follows Q-09 (Q-21).
