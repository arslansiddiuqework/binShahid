# apps/web — User website + customer portal (React)

React Router 8 in framework mode (server rendering, so pages rank on Google). See `docs/02-ARCHITECTURE.md`.

```bash
pnpm dev:web          # from the repo root → http://localhost:3000
pnpm --filter @binshahid/web typecheck
pnpm --filter @binshahid/web test
```

```
app/
├─ root.tsx       # document, root loader (market cookie, public config, consent), header/footer/widgets
├─ routes.ts      # route map (paths in lib/site.ts)
├─ routes/        # home, about, catalogue, product, service (7 service pages), contact, rfq*, legal, 404,
│                 # set-country (action), robots.txt, sitemap.xml
├─ components/
│  ├─ ui/         # button, fields, badge, sheet (dialog), accordion
│  ├─ layout/     # header + nav (PAGE-06), footer, logo, country selector
│  ├─ sections/   # page hero, section heading, process steps, FAQ, disclaimer, CTA, catalogue bits
│  ├─ forms/      # form kit (contact block, consent, uploads, Turnstile slot) + 6 enquiry forms
│  ├─ widgets/    # chat widget, cookie banner, preview banner
│  └─ art/        # hero illustration, product image placeholder
├─ content/       # service page definitions
├─ lib/           # config, market cookie, basket, catalogue mock, SEO, submit (mock)
└─ i18n/          # en.json (all UI text) — ar.json later, RTL ready
tests/            # content lint + i18n key coverage
```

**Preview mode:** forms and the catalogue use mock data until the API exists. Submissions are not sent anywhere.
