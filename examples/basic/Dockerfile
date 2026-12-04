# syntax=docker/dockerfile:1

# hadolint ignore=DL3057
FROM oven/bun:1.4.5-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# hadolint ignore=DL3057
FROM oven/bun:1.4.5-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build:version \
    && bun run build:dashboard \
    && bun build examples/basic/index.ts --target=bun --outfile=server.js

FROM oven/bun:1.4.5-alpine AS runner
# Upgrade every base package: a fixed CVE (openssl, busybox, ...) reaches the image on
# the next build instead of waiting for a new base digest.
RUN apk upgrade --no-cache
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup --system --gid 1001 telescope \
    && adduser --system --uid 1001 telescope

COPY --from=build --chown=telescope:telescope /app/server.js ./server.js

RUN chown telescope:telescope /app

USER telescope
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=3 \
    CMD ["sh", "-c", "wget -q --spider http://127.0.0.1:$PORT/"]
CMD ["bun", "server.js"]
