# syntax=docker/dockerfile:1.7

# ---- deps ----
FROM node:26.13-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Skip postinstall (nuxt prepare) here; the build step runs it with sources present.
RUN npm ci --no-audit --no-fund --ignore-scripts

# ---- build: Nitro bundles everything the server needs into .output ----
FROM deps AS build
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION} NUXT_TELEMETRY_DISABLED=1
COPY . .
RUN npx nuxt prepare && npx nuxt build

# ---- runtime: only the self-contained .output, non-root ----
FROM node:26.13-alpine AS runtime
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    APP_VERSION=${APP_VERSION} \
    HOST=0.0.0.0 \
    PORT=3000
WORKDIR /app
RUN apk add --no-cache tini
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/healthz >/dev/null || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", ".output/server/index.mjs"]
