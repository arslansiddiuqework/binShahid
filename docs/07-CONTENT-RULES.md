# 07 — Content & Compliance Rules

These come straight from the scope PDF. They apply to page copy, seed data, emails, PDFs **and** AI answers. The `compliance-reviewer` agent checks them; the content-lint test enforces the mechanical ones.

| # | Rule | PDF § |
|---|---|---|
| C-01 | Markets are **UAE** and **KSA** only. Never use "GCC" as a market label. Don't list other countries as served. | §2 |
| C-02 | Currencies: **AED** for UAE, **SAR** for KSA. | §2 |
| C-03 | Product prices are **indicative and subject to confirmation in the final quotation**. | §3 |
| C-04 | Supply/request models are only **Wholesale Supply, Amazon FBA, Noon FBN**. Never offer direct single-order fulfilment or a shopping cart. | §3, §15 |
| C-05 | Amazon/Noon requirements, approvals and acceptance are **subject to Amazon/Noon rules**. | §4 |
| C-06 | Advertise only services actually provided by BinShahid Nexus or authorised partners. **Do not promise customs brokerage, insurance or door-to-door delivery** unless the feature flag says it's offered. | §5 |
| C-07 | Show only **approved services and published rates**; custom needs → "Request a quote". | §6, §11 |
| C-08 | **No guarantees** of brand registry, listing approval or launch outcomes. | §8 |
| C-09 | Ledger/statements are **record-keeping, not a banking service**. | §9 |
| C-10 | Never imply we store card details; payments are processed by the payment provider. | §10 |
| C-11 | No Shopify services mentioned anywhere. | §15 |
| C-12 | Never invent rates, stock, customs charges, delivery timelines, approvals or availability — in copy or AI. | §11 |
| C-13 | Placeholder content must start with `[PLACEHOLDER]` and must never reach production. | §15 |
| C-14 | **Wholesale product prices only for registered, logged-in customers.** Visitors see Get a Quote, WhatsApp and the assistant; the assistant never gives visitors product prices. | §3, §3A, §11 |
| C-15 | Client success stories: published only with the client's **written consent**; sensitive details hidden or blurred; always say results are **examples of past clients, not a guarantee** of future sales or outcomes. | §1 |
| C-16 | Discounts, reward points and special offers are **confirmed in the final quotation** and never applied without admin approval. | §3A |
| C-17 | Company name is **BinShahid Nexus**; domain `binshahidnexus.com`. | Cover |

## Standard disclaimer snippets (stored in `apps/web/app/i18n/en.json` under `disclaimer.*`)
- **Indicative price:** "Prices shown are indicative and subject to confirmation in your final quotation."
- **Marketplace:** "Marketplace requirements, approvals and operational acceptance remain subject to Amazon and Noon rules."
- **Private label:** "We do not guarantee brand registry, listing approval or launch outcomes; these decisions are made by the relevant marketplace and authorities."
- **Ledger:** "This account record is for business record-keeping and reconciliation and is not a banking service."
- **Payments:** "Payments are processed securely by our payment provider. We do not store your card details."
- **AI:** "Our assistant answers from approved information only. For custom quotes, our team will contact you."
- **Success stories:** "These are examples of past clients' results, shared with their written consent. They are not a guarantee of future sales or outcomes."
- **Prices for customers:** "Wholesale prices are shown to registered customers after they log in." 

## Tone
Professional, clear, B2B. Short sentences. UK/International English (e.g. "optimisation", "catalogue" as used in the PDF).
