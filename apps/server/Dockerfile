# syntax=docker/dockerfile:1
# Build from the repo root:
#   docker build -f apps/server/Dockerfile -t todo-example-app-server .
#
# One image, two commands:
#   node dist/index.mjs    the HTTP API on :3000 (default)
#   node dist/migrate.mjs  apply the Drizzle migrations in ./drizzle, then exit
# Both read DATABASE_URL.

ARG NODE_VERSION=26
# Docker Hub or a mirror of it. CI passes the Harbor mirror.
ARG DOCKER_HUB=docker.io

FROM ${DOCKER_HUB}/library/node:${NODE_VERSION}-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true
# CI only (.gitlab-ci-dso.yml): npm registry settings and an extra CA, base64-encoded.
# Local builds leave both empty. They stay in this build stage, not in the final image.
ARG NPMRC_B64=""
ARG EXTRA_CA_B64=""
# Node's own root certificates plus the extra CA, so NODE_EXTRA_CA_CERTS always names a valid file.
RUN set -e; \
    if [ -n "$NPMRC_B64" ]; then echo "$NPMRC_B64" | base64 -d > /root/.npmrc; fi; \
    node -p "require('tls').rootCertificates.join('\\n')" > /root/ca.crt; \
    if [ -n "$EXTRA_CA_B64" ]; then echo "$EXTRA_CA_B64" | base64 -d >> /root/ca.crt; fi
ENV NODE_EXTRA_CA_CERTS=/root/ca.crt
# Same pnpm as package.json#devEngines.
RUN npm install -g pnpm@12.29.0 && npm cache clean --force
WORKDIR /repo

FROM base AS build
COPY . .
# Store and registry metadata are BuildKit caches: fast rebuilds, nothing left in the layer.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    --mount=type=cache,id=pnpm-cache,target=/root/.cache/pnpm \
    pnpm install --frozen-lockfile --ignore-scripts --store-dir /pnpm/store --filter "server..."
RUN pnpm --filter server run build
# Self-contained copy of apps/server with production dependencies only.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    --mount=type=cache,id=pnpm-cache,target=/root/.cache/pnpm \
    pnpm --filter server deploy --prod --ignore-scripts --store-dir /pnpm/store /out

FROM ${DOCKER_HUB}/library/node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
COPY --from=build /out/drizzle ./drizzle
# The image's `node` user, by uid so Kubernetes can check runAsNonRoot.
USER 1000:1000
EXPOSE 3000
CMD ["node", "dist/index.mjs"]
