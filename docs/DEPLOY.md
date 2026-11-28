# Deployment guide — staging and production (T0.10, T0.15)

Staging and production run the **same** `docker-compose.prod.yml` with different domains and secrets. Hosting provider and account ownership are client decisions (Q-11); this guide assumes a Linux VPS with Docker.

## 1. Server (once)
1. Create a VPS (2 vCPU / 4 GB RAM is enough for staging). Ubuntu LTS, SSH keys only, firewall open for 22, 80 and 443.
2. Install Docker Engine and the Compose plugin from Docker's official instructions.
3. Create a non-root deploy user in the `docker` group.

## 2. DNS
Point these records at the server's IP:

| Environment | Website | Admin | API |
|---|---|---|---|
| Staging | `staging.binshahidnexus.com` | `admin.staging.binshahidnexus.com` | `api.staging.binshahidnexus.com` |
| Production | `binshahidnexus.com` (+ `www`) | `admin.binshahidnexus.com` | `api.binshahidnexus.com` |

Caddy requests TLS certificates automatically on first start (SEC-03); ports 80/443 must be reachable.

## 3. Secrets — `.env.production` on the server (never committed)
Start from `.env.example` and set at least:

| Variable | Notes |
|---|---|
| `NODE_ENV` | `production` |
| `WEB_DOMAIN`, `ADMIN_DOMAIN`, `API_DOMAIN`, `ACME_EMAIL` | Domains from the table above |
| `WEB_URL`, `ADMIN_URL`, `API_URL`, `CORS_ORIGINS` | `https://` URLs of the same domains; `CORS_ORIGINS` = web + admin |
| `SITE_INDEXABLE` | `false` on staging (robots.txt blocks all, every page `noindex`); **`true` only on the live site at launch** |
| `MONGO_URI` | MongoDB Atlas connection string (replica set) — or `mongodb://mongo:27017/binshahid?replicaSet=rs0` with `--profile selfhost` |
| `REDIS_URL` | Managed Redis (`rediss://…`) — or `redis://:PASSWORD@redis:6379` with `--profile selfhost` and `REDIS_PASSWORD` |
| `SESSION_SECRET`, `CSRF_SECRET` | Long random strings (`openssl rand -base64 48`) |
| `TOTP_ENCRYPTION_KEY` | 32 bytes, base64 (`openssl rand -base64 32`). **Keep a backup** — losing it disables every admin's 2FA |
| `ADMIN_2FA_REQUIRED` | Leave `true` (the default). The API refuses to start with `false` in production; `false` is only for local development |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | From the Cloudflare Turnstile dashboard for the site's domain. **Required** — the API refuses to start in production without the secret (spam check on forms and chat) |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM` | `resend` in staging/production |
| `STORAGE_PROVIDER`, `S3_*` | Cloudflare R2 or AWS S3 bucket (private) |
| `PAYMENT_PROVIDER` | `mock` on staging until the gateway sandbox is set up (Q-02) |

The API refuses to start in production if secrets or `CORS_ORIGINS` are missing (`apps/api/src/config/env.ts`).

## 4. First deploy
```bash
git clone <repo> binshahid && cd binshahid
# copy .env.production onto the server (scp / secret manager), then:
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml run --rm api node -e "fetch('http://api:4000/v1/health/ready').then(r=>r.json()).then(console.log)"
```
Create the first super admin (prompts for a hidden password):
```bash
docker compose -f docker-compose.prod.yml run --rm -it api node dist/seed/create-admin.js
```
Then sign in at the admin domain and turn on two-factor authentication immediately.

**Never run `pnpm seed` against production** — it refuses to, because seed data is `[PLACEHOLDER]` content (C-13).

## 5. Updates
```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker image prune -f
```
Roll back by checking out the previous tag/commit and running the same command.

## 6. Still to do before launch (Phase 5)
- Backups: Atlas backups or daily `mongodump` to off-site storage, Redis AOF, media bucket versioning; restore drill (T5.03, SEC-04).
- Monitoring: Sentry DSN, uptime checks (T5.03).
- Email domain: SPF, DKIM, DMARC for `binshahidnexus.com` (T5.02).
- Replace every `[PLACEHOLDER]` value with client data (T5.01).
