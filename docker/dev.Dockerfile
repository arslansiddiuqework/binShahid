# Development image for api, worker, web and admin (T0.11). Source is bind-mounted; dependencies
# are installed into named volumes by the `deps` service so host (macOS) node_modules never leak in.
FROM node:26-slim
# Node 25+ ships without corepack, so install pnpm with npm (ADR-010).
# Note: `pnpm config set --global` crashed (exit 139) during the image build, so the store dir is
# passed on the command line instead (see the `deps` service).
RUN npm install -g pnpm@12.21.0
WORKDIR /app
ENV CI=true
