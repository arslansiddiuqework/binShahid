# Production image for the API and the BullMQ worker (T0.15). Multi-stage, non-root, no source.
FROM node:26-slim AS base
RUN npm install -g pnpm@12.21.0
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile --store-dir /pnpm/store --filter @binshahid/api...
COPY packages/shared packages/shared
COPY apps/api apps/api
# tsup bundles the workspace @binshahid/shared source into dist/.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm --filter @binshahid/api build \
 && pnpm --filter @binshahid/api deploy --prod --store-dir /pnpm/store --config.inject-workspace-packages=true /out \
 && cp -r apps/api/dist /out/dist

FROM node:26-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out /app
COPY --chown=node:node docker/worker-healthcheck.mjs /app/worker-healthcheck.mjs
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --retries=5 CMD node -e "fetch('http://localhost:4000/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
