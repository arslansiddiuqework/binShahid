# Deployment — Vercel + Render (ADR-015)

Self-hosted Docker + Caddy alternative: `docs/DEPLOY.md`.

| Part | Host | Domain | Config |
|---|---|---|---|
| Public website (`apps/web`, SSR) | Vercel | `binshahidnexus.com` (+ `www` → apex) | `apps/web/vercel.json` |
| Admin (`apps/admin`, SPA) | Vercel | `admin.binshahidnexus.com` | `apps/admin/vercel.json` |
| API (`apps/api`) | Render web service | `api.binshahidnexus.com` | `render.yaml` |
| Worker (BullMQ) | Render background worker | — | `render.yaml` |
| Redis | Render Key Value (`noeviction`, private) | — | `render.yaml` |
| MongoDB | MongoDB Atlas (replica set) | — | `MONGO_URI` |
| Files | Cloudflare R2 (S3-compatible) | — | `S3_*` |

The admin calls the API on its own domain: Vercel rewrites `admin.binshahidnexus.com/v1/*` to
`api.binshahidnexus.com/v1/*`, so the admin session cookie and CSRF stay first-party (same as the
Caddy setup). Leave `VITE_API_URL` unset.

## Status (6 Dec 2026)
- Vercel: `binshahid-web` and `binshahid-admin` deploy from `main`; `binshahidnexus.com`, `www` and `admin.` are attached. DNS for the domain is on Vercel (`ns1/ns2.vercel-dns.com`), so the `api` record is added there.
- MongoDB Atlas: project **BinShahid Nexus** with a free cluster `binshahid` (AWS Frankfurt, `EU_CENTRAL_1`, MongoDB 8.0; host `binshahid.zs6futf.mongodb.net`). Free tier is for staging-style use only; move to a dedicated tier on MongoDB 9.0 with backups before the public launch (ADR-010, T5.03). Still to do by the owner: database user and network access.
- Render: not created yet (owner signs up and creates the Blueprint).
- Website env vars exist on Vercel; `TURNSTILE_SITE_KEY` is still missing (required: the API rejects forms without a Turnstile token in production).

## 1. Accounts and services the owner creates first
1. **MongoDB Atlas** — cluster in a Middle East or EU region, database user, network access `0.0.0.0/0`
   (Render has no fixed outbound IPs on the starter plan). Copy the `mongodb+srv://…/binshahid` URI.
2. **Cloudflare R2** — bucket `binshahid-media`, an API token with read/write on it. Endpoint is
   `https://<account-id>.r2.cloudflarestorage.com`.
3. **Cloudflare Turnstile** — a widget for `binshahidnexus.com` → site key + secret key.
4. **Resend** — verify `binshahidnexus.com`, create an API key.
5. **Anthropic API key** — optional; leave empty to keep the assistant off.
6. `TOTP_ENCRYPTION_KEY` — generate with `openssl rand -base64 32`.

## 2. Render (API + worker + Redis)
1. Render → **New → Blueprint** → pick the GitHub repo → it reads `render.yaml`.
2. Fill in the `sync: false` values (same values for the API and the worker). Render won't deploy while any of them is empty. `ANTHROPIC_API_KEY` isn't in the Blueprint; add it later under the service's Environment to turn the AI chat on. Email and storage start as `mock`; switch them to `resend` / `s3` in the env group once Resend and R2 exist.
3. After the first deploy: **binshahid-api → Settings → Custom Domains** shows the DNS record for
   `api.binshahidnexus.com`.
4. Create the first super admin from **binshahid-api → Shell**: `node dist/seed/create-admin.js`.

## 3. Vercel (two projects from the same repo)
For each project: **Add New → Project → import the repo**, then:

| Setting | Website | Admin |
|---|---|---|
| Project name | `binshahid-web` | `binshahid-admin` |
| Root Directory | `apps/web` | `apps/admin` |
| Framework | React Router (from `vercel.json`) | Vite (from `vercel.json`) |
| Production branch | `main` | `main` |
| Domain | `binshahidnexus.com`, `www.binshahidnexus.com` (redirect to apex) | `admin.binshahidnexus.com` |

Turn on **Settings → Git → Ignored Build Step → "Only build if there are changes in the root directory
or packages/shared"** if you want to skip unrelated builds (optional).

**Website environment variables (Production):**
```
WEB_URL=https://binshahidnexus.com
PUBLIC_API_URL=https://api.binshahidnexus.com
API_INTERNAL_URL=https://api.binshahidnexus.com
SITE_INDEXABLE=false          # true only at launch (T5.02)
TURNSTILE_SITE_KEY=<site key>
WHATSAPP_NUMBER=
CONTACT_EMAIL=
CONTACT_PHONE=
GA_ID=
FLAG_OFFERS_CUSTOMS_BROKERAGE=false
FLAG_OFFERS_INSURANCE=false
FLAG_OFFERS_DOOR_TO_DOOR=false
FLAG_SHOW_PRICES_PUBLIC=true
```
**Admin:** no variables needed.

## 4. DNS (at the domain registrar / DNS host)
Use the exact values Vercel and Render show; typically:

| Name | Type | Value |
|---|---|---|
| `@` | A | Vercel's IP shown in the domain settings |
| `www` | CNAME | Vercel's CNAME target |
| `admin` | CNAME | Vercel's CNAME target |
| `api` | CNAME | `binshahid-api.onrender.com` |

Keep the existing MX/TXT records (email, Resend verification).

## 5. Check
- `https://api.binshahidnexus.com/v1/health` → 200
- `https://binshahidnexus.com` loads; Contact form submits (Turnstile)
- `https://admin.binshahidnexus.com` → sign in with 2FA

## Known follow-ups
- Admin requests reach the API through Vercel, so the API sees Vercel's IP for admin traffic and
  per-IP rate limits on admin routes are shared by all admins. Revisit `trust proxy` for admin routes.
- `docker-compose.prod.yml` + Caddy stay as the self-hosted alternative.
