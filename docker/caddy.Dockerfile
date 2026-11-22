# Caddy: HTTPS for web/admin/api and static hosting for the admin SPA (T0.15, SEC-03).
FROM node:26-slim AS admin-build
RUN npm install -g pnpm@12.21.0
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/admin/package.json apps/admin/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile --store-dir /pnpm/store --filter @binshahid/admin...
COPY packages/shared packages/shared
COPY apps/admin apps/admin
# The admin calls /v1 on its own domain; Caddy proxies that to the API (same-origin cookies).
RUN pnpm --filter @binshahid/admin build

FROM caddy:2-alpine
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=admin-build /repo/apps/admin/dist /srv/admin
