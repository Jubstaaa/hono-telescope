# hono-telescope

A debugging tool for Hono applications, inspired by Laravel Telescope: a dashboard that shows
you every request with the logs, queries, exceptions and outgoing calls that happened inside it.

**The same endpoint is also an MCP server.** Point Claude Code, Cursor or any MCP client at it
and your coding agent reads the running application's telemetry directly — the actual exception,
the request that produced it, and the queries that ran — instead of being handed a pasted stack
trace. Nothing else in the Hono ecosystem does that.

Two runtime dependencies (the official MCP SDK and Zod; Hono is a peer). Works on Node.js, Bun and edge runtimes such as Cloudflare Workers.

![The Telescope dashboard: a request list, one request with the queries it ran, the failed query marked with the driver's own error, and an exception with its stack trace](https://raw.githubusercontent.com/jubstaaa/hono-telescope/main/.github/telescope.gif)

[![hono-telescope MCP server](https://glama.ai/mcp/servers/Jubstaaa/hono-telescope/badges/score.svg)](https://glama.ai/mcp/servers/Jubstaaa/hono-telescope)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/jubstaaa/standup-mr)
[![npm version](https://badge.fury.io/js/hono-telescope.svg)](https://badge.fury.io/js/hono-telescope)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-Ready-black.svg)](https://bun.sh/)
[![Node.js](https://img.shields.io/badge/Node.js->=22-green.svg)](https://nodejs.org/)
[![GitHub stars](https://img.shields.io/github/stars/jubstaaa/hono-telescope?style=social)](https://github.com/jubstaaa/hono-telescope)
[![GitHub watchers](https://img.shields.io/github/watchers/jubstaaa/hono-telescope?style=social)](https://github.com/jubstaaa/hono-telescope)

## Features

- **MCP server**: the dashboard endpoint doubles as a Model Context Protocol server, so an AI agent can read live requests, exceptions and queries through five read-only tools (official MCP SDK; Hono is the only peer dependency).
- **HTTP monitoring**: incoming requests and outgoing `fetch` calls with headers, payloads and responses.
- **Exceptions and logs**: errors with stack traces and console output by level.
- **Database queries**: explicit per-client instrumentation for Prisma, Sequelize, MongoDB and Bun SQLite, with timings and failed queries.
- **Dashboard**: a React interface with live updates and tags.
- **Defaults that work**: zero configuration, small overhead, Bun and Node.js, full TypeScript types.

## Getting started

### Installation

```bash
npm install hono-telescope   # or: bun add hono-telescope
```

### Quick start

```typescript
import { Hono } from 'hono'
import { createTelescope, memoryStorage } from 'hono-telescope'

const app = new Hono()
const telescope = createTelescope({
    storage: memoryStorage({ maxEntries: 1000 }),
})

app.use('*', telescope.middleware())
app.route('/telescope', telescope.dashboard())

export default app
```

Visit `/telescope`. Telescope is on by default outside production and off inside it.

A full example with every feature is in [examples/basic/index.ts](./examples/basic/index.ts).

## Live demo

A hosted instance of [the example app](./examples/basic/index.ts), deployed from `main`; call a few endpoints and watch the entries appear.

**[Open the dashboard](https://hono-telescope.ilkerbalcilar.com/telescope)** — API base: `https://hono-telescope.ilkerbalcilar.com`

```bash
BASE=https://hono-telescope.ilkerbalcilar.com

curl $BASE/api/users                # incoming request + Bun SQLite queries
curl -X POST $BASE/api/import-users # outgoing fetch to JSONPlaceholder, plus inserts
curl -X POST $BASE/api/webhook      # outgoing POST whose payload is recorded, `token` redacted
curl -X POST $BASE/api/db-error     # UNIQUE violation, recorded as a failed query; 409, no exception
curl $BASE/api/mixed-clients-test   # the fetch call is captured, the axios call is not
curl $BASE/api/slow                 # 2s handler, to see the duration column
curl $BASE/api/error                # exception recorded as a child of its request
```

The demo runs with `memoryStorage({ maxEntries: 500 })` and no dashboard auth, so entries are
public, capped at 500 and gone on restart. Don't send anything you wouldn't publish.

## MCP Server

Telescope's dashboard doubles as an [MCP](https://modelcontextprotocol.io) server, so an AI
coding agent can read the running application's telemetry instead of being handed pasted stack
traces. There is nothing extra to mount — it is served from the dashboard you already mounted:

```typescript
app.route('/telescope', telescope.dashboard()) // MCP is at /telescope/mcp
```

```bash
claude mcp add --transport http telescope http://localhost:3000/telescope/mcp
```

| Tool                | What it answers                                                                        |
| ------------------- | -------------------------------------------------------------------------------------- |
| `recent_exceptions` | What just failed — each exception with its request and that request's logs and queries |
| `recent_requests`   | Which requests ran; filter by `minStatus`, `status`, `minDuration`, `uriContains`      |
| `request_detail`    | One request in full, untruncated, with every child entry                               |
| `slow_queries`      | The slowest recent queries and which request each ran in                               |
| `stats`             | How many entries of each type exist                                                    |

All five are read-only; there is no tool that clears or writes telemetry. `minStatus: 400` is
the one worth remembering — a handler that returns an error status without throwing records no
exception, so that filter is the only way to find those failures.

The endpoint is the official MCP SDK's Web-standard Streamable HTTP transport, stateless and
JSON-only, so it runs on Node.js, Bun and Cloudflare Workers; `GET` and `DELETE` answer `405`.

### Clients that only speak stdio

Many editors cannot point an MCP client at a URL. The package ships a bridge for them: it reads
one JSON-RPC message per line on stdin, forwards it to the endpoint your app already serves, and
writes the reply back on stdout.

```bash
claude mcp add telescope -- npx -y hono-telescope mcp-stdio \
  --url http://localhost:3000/telescope/mcp
```

```json
{
    "mcpServers": {
        "telescope": {
            "command": "npx",
            "args": ["-y", "hono-telescope", "mcp-stdio"],
            "env": { "TELESCOPE_URL": "http://localhost:3000/telescope/mcp" }
        }
    }
}
```

`--url` (or `TELESCOPE_URL`) is the only required option. For a dashboard behind
`dashboard.auth`, pass credentials as a header — `--header` is repeatable, and
`TELESCOPE_HEADER` takes one for clients that can only set environment variables:

```bash
npx -y hono-telescope mcp-stdio --url https://example.com/telescope/mcp \
  --header "Authorization: Basic $(printf 'user:pass' | base64)"
```

The bridge only forwards to the endpoint of your running app; it adds no tools or state.

> **The MCP endpoint exposes exactly what the dashboard exposes** — request and response
> bodies, headers and SQL — to whatever agent you connect. It is covered by `dashboard.auth`
> and by the same production refusal: with `enabled: true` under `NODE_ENV=production`,
> mounting without credentials throws.

## Configuration

```typescript
const telescope = createTelescope({
    ignorePaths: ['/health'],
    capture: { maxBodySize: 16_384 },
    dashboard: {
        auth: { username: 'admin', password: process.env.TELESCOPE_PASSWORD! },
    },
})
```

All options are optional — `createTelescope()` works with the defaults.

| Key                    | Type                     | Default                                                                                                                                                                                | Notes                                                                           |
| ---------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `enabled`              | `boolean`                | `NODE_ENV !== 'production'`                                                                                                                                                            | Disable in production by default                                                |
| `storage`              | `StorageAdapter`         | `memoryStorage({ maxEntries: 1000 })`                                                                                                                                                  | In-memory storage with 1000 entry limit                                         |
| `context`              | `ContextStrategy`        | `alsContext()`                                                                                                                                                                         | AsyncLocalStorage-based request context tracking                                |
| `collectors`           | `Collector[]`            | `[consoleCollector(), exceptionCollector(), fetchCollector()]`                                                                                                                         | Default collectors for console, exceptions, and fetch; pass `[]` to disable all |
| `dashboardPath`        | `string`                 | `'/telescope'`                                                                                                                                                                         | Dashboard mount path; must match the path in `app.route()`                      |
| `ignorePaths`          | `string[]`               | `['/.well-known']`                                                                                                                                                                     | Paths to exclude from monitoring                                                |
| `ignoreStaticAssets`   | `boolean`                | `true`                                                                                                                                                                                 | Skip monitoring requests for static files (.js, .css, .svg, etc.)               |
| `capture.requestBody`  | `boolean`                | `true`                                                                                                                                                                                 | Capture incoming request bodies                                                 |
| `capture.responseBody` | `boolean`                | `true`                                                                                                                                                                                 | Capture outgoing response bodies                                                |
| `capture.maxBodySize`  | `number`                 | `65536`                                                                                                                                                                                | Maximum bytes to capture per body (64 KB)                                       |
| `redact.headers`       | `string[]`               | `['authorization', 'cookie', 'set-cookie', 'x-api-key', 'proxy-authorization', 'x-auth-token', 'x-csrf-token', 'x-xsrf-token']`                                                        | Header names to redact                                                          |
| `redact.bodyKeys`      | `string[]`               | `['password', 'token', 'secret', 'apikey', 'authorization', 'access_token', 'refresh_token', 'id_token', 'client_secret', 'passwordconfirmation', 'password_confirmation', 'api_key']` | Object keys to redact in request/response bodies                                |
| `dashboard.auth`       | `DashboardAuth \| false` | `undefined`                                                                                                                                                                            | Optional basic auth for dashboard; required if `enabled: true` in production    |

### Mounting at a Custom Path

If you mount the dashboard at a path other than `/telescope`, you **must** set `dashboardPath` to the same value:

```typescript
const telescope = createTelescope({ dashboardPath: '/admin/debug' })
app.route('/admin/debug', telescope.dashboard())
```

The middleware uses `dashboardPath` to avoid recording the dashboard's own traffic, and the dashboard uses it to construct its base URL.

## Database Queries

Pass your database client to Telescope for query instrumentation. Prisma returns a new client—use the returned one:

```typescript
import { createTelescope } from 'hono-telescope'
import { PrismaClient } from '@prisma/client'

const telescope = createTelescope()
const prisma = telescope.instrumentPrisma(new PrismaClient())
// Use the returned `prisma` client, not the original
```

Supported databases:

```typescript
const prisma = telescope.instrumentPrisma(new PrismaClient())
telescope.instrumentSequelize(sequelize)
const mongoClient = new MongoClient(url, { monitorCommands: true })
telescope.instrumentMongo(mongoClient)
telescope.instrumentBunSqlite(db)
```

A failed query is recorded as `failed` with the client's error for Prisma, MongoDB and Bun SQLite.
Sequelize's `afterQuery` hook does not run on failure, so failed Sequelize queries are not recorded.

Call each `instrument*` method **once per client**. Unlike the collectors, they are not
idempotent (only `instrumentBunSqlite` guards against double wrapping), so instrumenting the
same client twice records every query twice.

`instrumentBunSqlite` wraps the `query` and `prepare` statement factories, so statement calls
(`all`, `get`, `run`, `values`) are recorded. Queries issued directly on the database —
`db.exec`, `db.run`, `db.all`, `db.get` — are not captured.

## Security

The dashboard exposes request and response bodies, headers, and SQL. Telescope is therefore disabled when `NODE_ENV === 'production'`. If you enable it there anyway, you must supply `dashboard.auth`; mounting without it throws.

You have two options for production:

1. **Supply credentials** to protect the dashboard with basic auth:

```typescript
createTelescope({
    enabled: true,
    dashboard: { auth: { username: 'admin', password: 'secret' } },
})
```

2. **Explicitly opt out of auth** to acknowledge full exposure (no auth, dashboard fully open):

```typescript
createTelescope({
    enabled: true,
    dashboard: { auth: false },
})
```

Sensitive headers (`authorization`, `cookie`, `set-cookie`, `x-api-key`, `proxy-authorization`, `x-auth-token`, `x-csrf-token`, `x-xsrf-token`) and body keys (`password`, `token`, `secret`, `apikey`, `authorization`, `access_token`, `refresh_token`, `id_token`, `client_secret`, `passwordconfirmation`, `password_confirmation`, `api_key`) are redacted by default, at any nesting depth. Redaction is recursive through nested objects and arrays, case-insensitive, and replaces values with `[REDACTED]` rather than deleting them.

## Limitations

- **Outgoing request bodies are captured only when they are already in memory** — a string,
  a `URLSearchParams` or an `ArrayBuffer`. A `ReadableStream`, `FormData` or `Blob` body, and
  the body of a `Request` object passed as the first argument to `fetch`, are skipped and the
  payload stays empty. Reading those would either consume the body the caller is about to send
  or force a `clone()` that can stall on Node.
- **Streamed responses are not captured.** Bodies sent with Hono's `streamText`, `streamSSE`
  and `stream()` are recorded without a body, detected by `Transfer-Encoding: chunked` or a
  missing content type; a hand-built streaming `Response` with a text content type should set
  `Transfer-Encoding: chunked` to opt out of buffering.
- **Request and response bodies larger than `capture.maxBodySize` are recorded as metadata
  only** (`{ truncated: true, size }`), and a non-JSON `text/*` request body is recorded as
  `{ body: text }`. A JSON array body is wrapped so that a recorded body is always an object:
  `{ body: [...] }` for requests, `{ response: [...] }` for responses. Redaction still reaches
  inside the array.

## Custom Storage Adapters

Implement `StorageAdapter` and verify it against the contract suite that ships with the
package:

```typescript
import { runStorageContract } from 'hono-telescope/testing'
import { myStorage } from './my-storage'

runStorageContract('myStorage', () => myStorage())
```

The suite (a Vitest suite; run it with your own test runner installed) pins the two ordering
guarantees the dashboard relies on: `list` returns newest first, and `findByParent` returns
oldest first.

## Development

```bash
bun install
bun run build                            # also generates the inlined dashboard bundle
bun run dev                              # TypeScript watcher
bun run dev:example                      # example app on http://localhost:3000, dashboard at /telescope
bash examples/basic/test-all-endpoints.sh  # calls every example endpoint to fill the dashboard
```

## License

[MIT](LICENSE)
