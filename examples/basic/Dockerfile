# syntax=docker/dockerfile:1

# ─── deps ────────────────────────────────────────────────────────────────
# The full install, not --production: this image serves the example app, which
# imports axios and dayjs, and both are devDependencies of the library. Pruning
# them leaves an image that cannot start.
# Lifecycle scripts are skipped: `prepare` builds the dashboard and needs the
# sources, which only the build stage copies.
FROM oven/bun:1.4.5-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# ─── build ───────────────────────────────────────────────────────────────
# Build it from the repository root: docker build -f examples/basic/Dockerfile .
# `build:dashboard` runs vite and inlines the dashboard bundle into
# src/core/hono/dashboard-assets.ts, `build:version` writes src/core/version.ts;
# the example then imports the library source directly.
#
# The bundle step puts the example into one file so the runner needs no
# node_modules at all. node_modules is 295MB here and almost all of it (antd,
# typescript, babel) is build-time only, while the example's entire runtime
# surface is axios, dayjs, hono and the bun:sqlite builtin.
FROM oven/bun:1.4.5-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build:version \
    && bun run build:dashboard \
    && bun build examples/basic/index.ts --target=bun --outfile=server.js

# ─── runner ──────────────────────────────────────────────────────────────
# Bun, not Node: the example reads its data through bun:sqlite.
FROM oven/bun:1.4.5-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup --system --gid 1001 telescope \
    && adduser --system --uid 1001 telescope

COPY --from=build --chown=telescope:telescope /app/server.js ./server.js

# The example opens example.db relative to the working directory, so the
# runtime user has to be able to create it there.
RUN chown telescope:telescope /app

USER telescope
EXPOSE 3000

CMD ["bun", "server.js"]
