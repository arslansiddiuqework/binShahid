# 03 — Data Model (MongoDB + Mongoose)

Conventions:
- One Mongoose model per collection in `apps/api/src/modules/<domain>/*.model.ts`. Use `timestamps: true` (`createdAt`, `updatedAt`) and `strict` schemas.
- The matching zod schema lives in `packages/shared/src/schemas` and is the single source for API validation and frontend forms.
- References use `ObjectId` + `ref`. Sub-documents are used for line items, tiers and status history (they are always read with their parent).
- **Collection names are exactly as written below (kebab-case, e.g. `ledger-entries`, `audit-logs`, `rate-items`).** Set them explicitly in every schema with the `collection` option (`new Schema({...}, { collection: 'ledger-entries' })`) — never rely on Mongoose's auto-pluralisation (which would produce `ledgerentries`). Model names stay PascalCase singular (`LedgerEntry`).
- Money = `{ amountMinor: integer, currency: 'AED' | 'SAR' }`. Country = `'AE' | 'SA'` (display: "UAE", "KSA"). Enums are exact — do not add values without updating the PRD.

## Settings (single documents)

Stored in a `settings` collection, one document per `key`, cached in Redis and cleared on update.

**Source of truth:** the `settings` collection is authoritative at runtime. Env vars such as `CUSTOMER_PORTAL_ENABLED` are only the **initial default**: the API writes them into `feature-flags` when that document does not exist yet (first boot / seed). After that, changing the env var has no effect — admins change flags in the admin settings screen.

| Key | Fields |
|---|---|
| `site-settings` | companyName, logo, contactEmail, phone, whatsappNumber, address(es) per country, social links (`facebook`, `instagram`, `linkedin` URLs, SOC-01), default SEO, analytics IDs, keyFigures[] (≤ 4 × {value, label}; real client figures only, empty = built-in neutral facts; T1.30) |
| `country-settings` | per country: code, label ("UAE"/"KSA"), currency (AED/SAR), vatRate, vatEnabled, timezone (Asia/Dubai / Asia/Riyadh), enabled |
| `feature-flags` | customerPortal, *(showPricesPublic removed 27 Nov 2026: prices are login-only, CAT-02)*, offersCustomsBrokerage, offersInsurance, offersDoorToDoor, aiPricingAnswers, whatsappNotifications, arabicEnabled |
| `navigation` | main nav (11 items, PAGE-06), footer links |
| `notification-settings` | recipients per event: rfq.new, enquiry.new, lead.new, payment.updated (emails, WhatsApp numbers) |
| `ai-settings` | enabled, model, monthlyBudgetUSD, maxMessagesPerSession, handoff message, disclaimer text |

## Users & customers

| Collection | Key fields | Access |
|---|---|---|
| `admins` (login; passwordHash = argon2, totpSecret encrypted) | name, email, roles[]: `super_admin` \| `sales` \| `accounts` \| `operations` \| `content_editor`, 2FA (optional) | super_admin manages |
| `customers` (login only if `customerPortal` flag; passwordHash, emailVerifiedAt) | **built (T2.14):** firstName, lastName, email, phone, country, address, status, emailVerifiedAt, googleSub, sessionVersion, one-time token hashes · **planned:** businessName, contactPerson, country, email, phone, whatsapp, billingAddress, shippingAddress, vatNumber?, status (active/inactive), internalNotes (admin-only, removed by `toPortalJSON`), **category** (`direct` \| `referred`, PRC-01/02), discountPercent?, specialPrices[] {product, country, unitPriceMinor}, **partner?** (ref referral-partners, set once; admin-only change, REF-10), referralStatus (`pending` \| `confirmed`), activationTokenHash?, activatedAt? | customer reads/updates own profile (not notes) |

| `referral-partners` (login; passwordHash, REF-01..06) | name, email, phone, nationality, idType (`emirates_id` \| `iqama` \| `national_id`), idNumberEnc (AES-GCM), idNumberHash (HMAC, **unique**), idExpiry, idFrontMedia, idBackMedia (private), payout {accountName, bankName, ibanEnc}, consentAt, code (unique), status (`pending_verification` \| `active` \| `reverification_required` \| `suspended`), verification {method `video_call`\|`in_person`, at, by, notes}, terms {discountPercent?, commissionType `percent`\|`fixed`, commissionValue, periodMonths?, conditions} | ID fields only for `super_admin` / `accounts` |

## Content

| Collection | Key fields |
|---|---|
| `pages` | title, slug, blocks (hero, rich text, process steps, FAQ block, CTA, form embed), SEO |
| `services` | name, slug, summary, description, processSteps[], disclaimers[], formType (`fba_fbn` \| `china` \| `3pl` \| `va` \| `private_label_amazon` \| `private_label_noon` \| `general`), packages[] (for VA: exactly `basic` \| `standard` \| `premium` — tier, name, inclusions[], monthlyPrice?, conditions; VA-02), included[] / notIncluded[] (optional checklist, T1.29), shippingTransit {sea_fcl, sea_lcl, air} (China only, indicative text, T1.29), published |
| `faqs` | question, answer (approved text), category (service enum + `general`, `wholesale`, `moq`), countries[] (AE/SA/both), status `draft`\|`published`, lastReviewedAt, reviewedBy |
| `media` | file, alt (required) |
| `success-stories` (STORY-01..05) | title, slug (unique), clientName, showClientName (bool), country?, service (`wholesale` + service form types except general), summary, body, video {provider `youtube`\|`vimeo`, videoId}?, screenshots[] {media (image), alt, caption}, consent {confirmed, date, reference}, status `draft`\|`published` (published only with consent confirmed + date + reference — enforced in zod **and** the model), order, updatedBy. Screenshots are served by the API only for published stories (`/v1/public/success-stories/:slug/screenshots/:n`); the bucket stays private |

## Catalogue & RFQ

| Collection | Key fields |
|---|---|
| `product-categories` | name, slug, parent?, order |
| `products` | name, slug, sku (unique), category, images[], description, specifications (key/value[]), fbaEligible, fbnEligible, published, **countryOffers[]**: { country, available, stockStatus (`in_stock`\|`limited`\|`on_request`\|`out_of_stock`), stockQty (admin-only), moq, showPrice, priceTiers[]: { minQty, unitPriceMinor } } , currency derived from country |
| `rfqs` | reference (e.g. `RFQ-AE-2026-000123`), country, supplyModel (`wholesale` \| `amazon_fba` \| `noon_fbn`), lines[]: { product, sku, qty, moqAtRequest, indicativeUnitPriceMinor? }, prepRequirements[] (Amazon FBA / Noon FBN only), contact {name, company, email, phone, whatsapp}, customer? (linked/created), notes, attachments[], status (`new` \| `under_review` \| `quotation_sent` \| `accepted` \| `closed`), statusHistory[] {status, at, by}, assignedTo |
| `service-requests` | reference, type (formType enum), country, details (object validated by the zod schema for its type; stored as a sub-document), contact, customer?, attachments[], status (same 5 RFQ statuses), statusHistory[], assignedTo |

### FBA/FBN request details (MKT-02)
marketplace (`amazon`\|`noon`), destinationCountry, lines[] {product/sku, qty}, prepRequirements[] (`labelling`, `fnsku_barcode`, `polybag`, `bundling_kitting`, `repacking`, `other`), prepNotes

### China request details (CHN-02)
productType, supplierKnown (bool), supplierName?, originCity?, destinationCountry, destinationCity, destinationType (`warehouse`\|`port`\|`address`), destinationDetail, cartons, dimensions {l,w,h,unit}, grossWeightKg, shippingMethod (`sea`\|`air`\|`express`\|`not_sure`), insuranceRequested? (only if flag on), notes

### Offers & points
| Collection | Key fields |
|---|---|
| `special-offers` (OFR-01/02) | product, country, type (`price`\|`percent`), value, startsAt, endsAt?, weekdays[]? (0–6), active; live when active and now in window — no expiry job |
| `points-entries` (append-only, PTS-01..03) | customer, type (`award`\|`redeem`\|`adjustment`\|`reversal`), points (+/−), reference (quotation/invoice), reason, createdBy |
| `commission-entries` (append-only, COM-01..04) | partner, customer, invoice, payment, amountMinor, currency, status (`pending`\|`approved`\|`paid`), reversalOf?, payout {ref, paidAt, by}? |

## Quote-to-cash

| Collection | Key fields |
|---|---|
| `quotations` | reference (`QT-AE-2026-000045`), source (rfq \| service-request), customer, country, currency, lines[] { lineType, description, qty, unit, unitPriceMinor, totalMinor, optional (bool) }, subtotal, vat, total, validUntil, terms, status (`draft`\|`sent`\|`accepted`\|`rejected`\|`expired`), acceptToken (signed), pdf |
| `invoices` | number (sequential per country, `INV-AE-2026-0001`), customer, quotation?, country, currency, lines[], subtotal, vatRate, vat, total, amountPaidMinor, allowPartial (bool, default false), dueDate, status (`draft`\|`issued`\|`partially_paid`\|`paid`\|`void`), pdf |
| `payment-links` | token (random, unguessable, unique — identifies the link in our `/pay/:token` URL; never a sequential id), invoice or quotation, amountMinor (full or partial), currency, provider, providerRef, url (provider redirect), expiresAt, status (`active`\|`used`\|`expired`\|`cancelled`), createdBy |
| `payments` | transactionRef (provider id, unique = idempotency), provider, customer, invoice, paymentLink, amountMinor, currency, method, status (`pending`\|`paid`\|`failed`\|`refunded`), flagged (bool, default false), flagReason?, paidAt, rawEventId, receiptPdf |
| `ledger-entries` (append-only) | customer, currency, date, type (`invoice`\|`payment`\|`refund`\|`adjustment`\|`opening_balance`), debitMinor, creditMinor, reference (invoice/payment), description, createdBy, reason (required for adjustment) |

**Quotation line types (CHN-03 + general):** `product_cost`, `china_local_charges`, `freight`, `insurance`, `destination_charges`, `duties_taxes`, `final_delivery`, `service_fee`, `3pl_service`, `other`.

**Posting rules:** invoice issued → debit total; verified payment → credit amount; refund → debit amount; adjustment → debit or credit with reason. Balance (per customer, per currency) = Σdebit − Σcredit (positive = customer owes).

## 3PL operations (TPL-04)

| Collection | Key fields |
|---|---|
| `warehouses` | name, country, address |
| `inbound-receipts` | reference, customer, warehouse, receivedAt, lines[] {sku, description, qty, cartons, pallets, cbm}, notes, attachments |
| `stock-movements` | customer, warehouse, sku, qty (+/−), type (`inbound`\|`pick`\|`dispatch`\|`adjustment`\|`return`\|`transfer`), reference, at, by |
| `storage-records` | customer, warehouse, periodStart, periodEnd, pallets, cbm, notes |
| `pick-pack-jobs` | reference, customer, orderRef, lines[] {sku, qty}, status (`pending`\|`picked`\|`packed`\|`dispatched`), dispatchRef, courier, dispatchedAt |

Stock on hand = Σ stock-movements.qty per customer/warehouse/sku.

## Rate cards (TPL-01..05, AI-03..05)

| Collection | Key fields |
|---|---|
| `rate-cards` | name, category (`3pl`\|`china_sourcing_logistics`\|`va_packages`\|`listing_fees`\|`private_label`\|`other`), status (`draft`\|`published`) |
| `rate-items` | rateCard, service (e.g. `storage`, `inbound_receiving`, `labelling`, `fnsku_labelling`, `bundling_kitting`, `repacking`, `pick_pack`, `warehousing`, `inventory_handling`, `dispatch_coordination`, …), country, currency, pricingUnit (`per_unit`\|`per_order`\|`per_carton`\|`per_pallet`\|`per_cbm`\|`per_shipment`\|`per_month`), period? (`per_month` for storage combos), priceMinor, minimumChargeMinor?, tiers[] {minQty, priceMinor}, conditions (text), effectiveFrom, effectiveTo?, published |

Public/AI visible rule: `published = true AND rateCard.status = published AND effectiveFrom ≤ today AND (effectiveTo is null OR effectiveTo ≥ today)`.

## AI & leads

| Collection | Key fields |
|---|---|
| `leads` | source (`chatbot`\|`form`\|`whatsapp`), name, company, country, email, whatsapp, service, quantity, details (JSON), chatSession (ObjectId ref), status (`new`\|`contacted`\|`qualified`\|`converted`\|`closed`), assignedTo |
| `chat-sessions` | sessionId, country, messages[] {role, content, toolCalls?, at}, lead?, tokensUsed, flagged |

## System

| Collection | Key fields |
|---|---|
| `audit-logs` | actor (ref admins), entity, entityId, action (`create`\|`update`\|`delete`\|`status_change`), diff, at |
| `notifications-log` | event, channel (`email`\|`whatsapp`), to, status, error?, at |
| `counters` | key (e.g. `INV-AE-2026`), value — for sequential numbering in a transaction |

## Indexes (create in the models; verify with `db.<collection>.getIndexes()`)

| Collection | Index | Why |
|---|---|---|
| products | `{ sku: 1 }` unique; `{ slug: 1 }` unique; `{ published: 1, "countryOffers.country": 1, "countryOffers.available": 1 }`; text index on name + sku | Country-filtered catalogue, search |
| rfqs / service-requests / quotations / invoices | `{ reference: 1 }` unique (invoices: `{ number: 1 }` unique); `{ status: 1, createdAt: -1 }`; `{ customer: 1 }` | Admin lists, portal |
| payments | `{ transactionRef: 1 }` unique; `{ flagged: 1, createdAt: -1 }` | Webhook idempotency; accounts review queue |
| payment-links | `{ token: 1 }` unique; `{ invoice: 1 }`; `{ quotation: 1 }` | Pay-page lookup; links per document |
| ledger-entries | `{ customer: 1, currency: 1, date: 1 }` | Balances and statements |
| stock-movements | `{ customer: 1, warehouse: 1, sku: 1, at: 1 }` | Stock on hand |
| rate-items | `{ country: 1, service: 1, published: 1, effectiveFrom: 1 }` | AI and public rate lookup |
| faqs | `{ status: 1, category: 1 }`; text index on question + answer | AI `search_faqs` |
| counters | `{ key: 1 }` unique | Sequential numbering |
| customers / admins | `{ email: 1 }` unique (lower-cased) | Login |
| chat-sessions | `{ sessionId: 1 }` unique; TTL index if a retention period is set (Q-09) | |

## Transactions (must use `session.withTransaction`)
- Issuing an invoice: counter increment + invoice status + ledger debit.
- Processing a verified payment: payment upsert + invoice amountPaid/status + ledger credit + payment-link status.
- Refund and adjustment postings.

MongoDB transactions need a **replica set**. Docker dev runs a single-node replica set (`rs0`); Atlas has one by default.

## Append-only ledger enforcement
In `ledger-entry.model.ts`, add `pre` hooks for `updateOne`, `updateMany`, `findOneAndUpdate`, `deleteOne`, `deleteMany`, `findOneAndDelete` and `save` (when `!isNew`) that throw. Expose no update or delete routes. Add tests that prove updates and deletes fail.
