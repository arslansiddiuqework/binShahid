# Production image for the public website (React Router SSR) (T0.15).
FROM node:26-slim AS base
RUN npm install -g pnpm@12.21.0
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile --store-dir /pnpm/store --filter @binshahid/web...
COPY packages/shared packages/shared
COPY apps/web apps/web
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store pnpm --filter @binshahid/web build \
 && pnpm --filter @binshahid/web deploy --prod --store-dir /pnpm/store --config.inject-workspace-packages=true /out \
 && cp -r apps/web/build /out/build

FROM node:26-slim AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /out /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --retries=5 CMD node -e "fetch('http://localhost:3000/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node_modules/.bin/react-router-serve", "build/server/index.js"]
