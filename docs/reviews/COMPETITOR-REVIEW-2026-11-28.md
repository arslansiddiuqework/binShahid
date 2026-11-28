# Competitor review — 28 Nov 2026

**Why:** the owner asked to look at related websites and add their major features to ours.

**Rule we follow:** CLAUDE.md says no features outside the PRD without updating it first. Every proposal below is either inside the current scope (we can build it now) or needs the owner's OK and a PRD change.

## Sites reviewed
| Site | What it is | Main features we noticed |
|---|---|---|
| [AMZ Prep — wholesale](https://amzprep.com/wholesale-prep-services/) | Large FBA wholesale prep provider (mainly North America) | Key-figures band (units per month, turnaround, accuracy); 5-step "dock to shelf" process; wholesale vs standard prep comparison table; product categories with handling notes; "key takeaways" and definition blocks; FAQ |
| [SamVertex — Amazon prep](https://samvertex-docs.pages.dev/services/amazon-prep/) | China → Dubai consolidation and FBA prep | "What's included" checklist; choose where to prep (China or Dubai) with pros and cons; "who it's for"; "common mistakes to avoid"; photo proof before shipping |
| [Xeller](https://www.designrush.com/agency/profile/xeller) | Dubai Amazon/Noon operations agency | Positioned as "one operating partner"; industries served; client types |
| [SourceToGulf](https://clutch.co/profile/sourcetogulf) | China sourcing for UAE/KSA SMEs | Small test orders; samples first; landed-cost estimates; help with SABER / SFDA / MOHAP paperwork; Arabic-English packaging |
| [Tradeling](https://www.tradeling.com/ae-en) | Large UAE/KSA B2B marketplace | Quick RFQ on the home page (product + quantity); category grid; bulk discounts; brand stores; credit terms |
| [Tiger Logistics — Middle East](https://tigerlogisticschina.com/regions/middle-east/) | China → Gulf freight forwarder | Sea / air / express comparison with typical transit times; ports and airports; "what's included"; "we reply within 24 hours" |

## What we already match
- Numbered process steps on each service page.
- FAQs on each service page.
- Quote forms per service.
- WhatsApp and the AI chat assistant.
- Catalogue with MOQ and tier prices (prices for logged-in customers only).
- RFQ basket.
- Success stories.
- Disclaimers.

Several sites have none of the AI chat, the RFQ basket or the per-country catalogue.

## Proposals
### A. Fits the current scope — can build now (content is CMS-editable; figures are `[PLACEHOLDER]` until the client supplies them)
| # | Feature | Where | Requirement it supports | Note |
|---|---|---|---|---|
| A1 | **FAQ rich results** (FAQPage schema) | Service pages | TECH-01 SEO | No content needed; uses the published FAQs |
| A2 | **Quick quote on the home page**: product/service + quantity + email, which opens a short enquiry | Home | PAGE-02, FORM-01 | Uses the existing enquiry API, spam check and confirmation email |
| A3 | **Supply-model comparison table** (Wholesale vs Amazon FBA vs Noon FBN: who it's for, what we do, what you do) | Wholesale page + RFQ step | CAT-06 | Exactly three models; no promises |
| A4 | **Shipping-mode guide** (sea FCL/LCL, air, express: when to use each, *typical* transit ranges) | China Sourcing page | CHN-01 | Ranges are CMS fields marked "indicative, confirmed in your quotation"; door-to-door only when the flag is on |
| A5 | **"What's included / not included" checklist** per service | Service pages | PAGE-03 | Makes clear what we don't do (e.g. no customs brokerage unless the flag is on) |
| A6 | **Key-figures band** (e.g. years in business, products, markets) | Home + About | PAGE-01 | Hidden until the client enters real figures; we never invent them |
| A7 | **Industries / categories served** grid linking to the catalogue | Home | CAT-01 | Uses existing categories |
| A8 | **Product compliance guide** (KSA SABER / SFDA, UAE ECAS / MOHAP: what documents buyers usually need) | China Sourcing FAQ / page section | CHN-04 | Information only, with a disclaimer; no promise to handle approvals |

### B. Needs the owner's decision and a PRD update
| # | Feature | Why it needs a decision |
|---|---|---|
| B1 | Guides / blog ("common mistakes in FBA prep", "SABER explained") | New section and content work; good for SEO |
| B2 | Samples and small test orders for China sourcing | A business offer: minimums, fees |
| B3 | "We reply within X hours" promise | A service commitment the team must meet |
| B4 | Photo proof and shipment tracking in the customer portal | Portal is Phase 3/4 and depends on Q-04 |
| B5 | Arabic version earlier than Phase 4 | PAGE-05 schedule |
| B6 | Brand pages for distributed brands | Needs brand agreements |

### Not recommended
- **Public rate cards (per-unit prices):** against our rules. Prices are indicative and login-only, and online payment is only for approved quotations.
- **Credit terms / "buy now, pay later":** payments scope; this isn't a financing service.
- **Shopping cart / express delivery:** no cart, and no direct single-order fulfilment.
- **"GCC" wording** used by several competitors: we stay UAE/KSA only.

## Recommendation
Build A1–A8 as Phase 1 content tasks. Put the B items to the client as new open questions.

**Status (28 Nov 2026):** the owner approved A1–A8. They're built as T1.29 and T1.30, and the B items are open questions Q-22 to Q-27.
