# syntax=docker/dockerfile:1
# Build from the repo root:
#   docker build -f apps/web/Dockerfile -t todo-example-app-web .
#
# Serves the built SPA on :8080 and proxies /api/ to $API_UPSTREAM (host:port of the server),
# so the browser keeps calling its own origin, as in `vp dev`.

ARG NODE_VERSION=26
# Docker Hub or a mirror of it. CI passes the Harbor mirror.
ARG DOCKER_HUB=docker.io

FROM ${DOCKER_HUB}/library/node:${NODE_VERSION}-slim AS build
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
COPY . .
# Store and registry metadata are BuildKit caches: fast rebuilds, nothing left in the layer.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    --mount=type=cache,id=pnpm-cache,target=/root/.cache/pnpm \
    pnpm install --frozen-lockfile --ignore-scripts --store-dir /pnpm/store --filter "web..."
RUN pnpm --filter web run build

FROM ${DOCKER_HUB}/nginxinc/nginx-unprivileged:1.29-alpine AS runtime
ENV API_UPSTREAM=server:3000
COPY apps/web/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
