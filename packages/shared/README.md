# packages/shared — Code shared by api, web and admin

```
src/
├─ enums.ts      # Country (AE, SA), Currency (AED, SAR), SupplyModel, RfqStatus, PaymentStatus … exact values from the PRD
├─ schemas/      # zod schemas: rfq, enquiry forms, quotation, invoice, rate item, faq …
├─ money.ts      # integer minor units, formatting, price tiers
├─ styles/theme.css  # Tailwind v4 design tokens shared by web and admin (`@import "@binshahid/shared/theme.css"`)
└─ types.ts
```
One source of truth: the frontend forms and the backend validation import the same schemas.
