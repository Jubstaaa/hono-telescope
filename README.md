# hono-telescope

A debugging tool for Hono applications, inspired by Laravel Telescope: a dashboard of every request with the logs, queries, exceptions and outgoing calls that happened inside it. The same endpoint is an MCP server, so a coding agent reads the running application's telemetry directly instead of a pasted stack trace.

Two runtime dependencies (the official MCP SDK and Zod; Hono is a peer). Works on Node.js, Bun and edge runtimes such as Cloudflare Workers. [Try the live demo](https://hono-telescope.ilkerbalcilar.com/telescope).

![The Telescope dashboard: a request list, one request with the queries it ran, the failed query marked with the driver's own error, and an exception with its stack trace](https://raw.githubusercontent.com/jubstaaa/hono-telescope/main/.github/telescope.gif)

## Features

- **MCP server**: the dashboard endpoint doubles as a Model Context Protocol server, so an AI agent can read live requests, exceptions and queries through five read-only tools (official MCP SDK; Hono is the only peer dependency).
- **HTTP monitoring**: incoming requests and outgoing `fetch` calls with headers, payloads and responses.
- **Exceptions and logs**: errors with stack traces and console output by level.
- **Database queries**: explicit per-client instrumentation for Prisma, Sequelize, MongoDB and Bun SQLite, with timings and failed queries.
- **Dashboard**: a React interface with live updates and tags.
- **Defaults that work**: zero configuration, small overhead, Bun and Node.js, full TypeScript types.

## Architecture

```mermaid
flowchart LR
    req[Incoming request] --> mw[telescope.middleware]
    mw --> ctx[AsyncLocalStorage context]
    ctx --> col[Collectors: console, exceptions, fetch]
    ctx --> db[instrument Prisma, Sequelize, MongoDB, Bun SQLite]
    mw & col & db --> rec[Recorder with redaction]
    rec --> store[(StorageAdapter, memory by default)]
    store --> dash[Dashboard React bundle]
    store --> mcp[MCP Streamable HTTP]
    mcp --> stdio[mcp-stdio bridge CLI]
```

The middleware opens a request context; collectors and database instrumentation attach every entry to it as a child, and the recorder redacts before anything is stored. The dashboard is a Vite build inlined into the package, so `telescope.dashboard()` serves it with no static files to host, and the MCP tools read the same storage.

- Database clients are instrumented explicitly, not by patching modules, so nothing depends on module loading order or a Node-only hook.
- Storage is an interface with a shipped contract suite, so an adapter can be verified the same way `memoryStorage` is.

## Getting started

```bash
npm install hono-telescope   # or: bun add hono-telescope
```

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

## Usage

### Live demo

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

The demo runs with `memoryStorage({ maxEntries: 100 })`, `capture.maxBodySize: 8192`, no dashboard
auth and `dashboard.readOnly: true`, so entries are public, capped at 100 per type, cannot be
cleared by visitors and are gone on restart. Don't send anything you wouldn't publish.

### MCP server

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

#### Clients that only speak stdio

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
> mounting without credentials throws. A browser request from another origin is refused, so a web
> page cannot call the tools; clients that send no `Origin` header, such as agents and the stdio
> bridge, are served.

### Configuration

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

| Key                      | Type                     | Default                                                        | Notes                                                                              |
| ------------------------ | ------------------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `enabled`                | `boolean`                | `NODE_ENV !== 'production'`                                    | Disable in production by default                                                   |
| `storage`                | `StorageAdapter`         | `memoryStorage({ maxEntries: 1000 })`                          | In-memory storage keeping the newest 1000 entries of each type                     |
| `context`                | `ContextStrategy`        | `alsContext()`                                                 | AsyncLocalStorage-based request context tracking                                   |
| `collectors`             | `Collector[]`            | `[consoleCollector(), exceptionCollector(), fetchCollector()]` | Default collectors for console, exceptions, and fetch; pass `[]` to disable all    |
| `dashboardPath`          | `string`                 | `'/telescope'`                                                 | Dashboard mount path; must match the path in `app.route()`                         |
| `ignorePaths`            | `string[]`               | `['/.well-known']`                                             | Paths to exclude from monitoring                                                   |
| `ignoreStaticAssets`     | `boolean`                | `true`                                                         | Skip monitoring requests for static files (.js, .css, .svg, etc.)                  |
| `capture.requestBody`    | `boolean`                | `true`                                                         | Capture incoming request bodies                                                    |
| `capture.responseBody`   | `boolean`                | `true`                                                         | Capture outgoing response bodies                                                   |
| `capture.maxBodySize`    | `number`                 | `65536`                                                        | Maximum bytes to capture per body (64 KB)                                          |
| `redact.headers`         | `(string \| RegExp)[]`   | Common auth and session headers, listed under Security         | Header names or patterns to redact                                                 |
| `redact.bodyKeys`        | `string[]`               | Common password and token keys, listed under Security          | Object keys to redact in request and response bodies                               |
| `dashboard.auth`         | `DashboardAuth \| false` | `undefined`                                                    | Optional basic auth for dashboard; required if `enabled: true` in production       |
| `dashboard.readOnly`     | `boolean`                | `false`                                                        | Removes `POST /api/clear` and the clear button; the MCP tools are always read-only |
| `dashboard.allowedHosts` | `string[]`               | `undefined`                                                    | Hostnames the dashboard and MCP endpoint answer on; other `Host` headers get 403   |

#### Mounting at a custom path

If you mount the dashboard at a path other than `/telescope`, you **must** set `dashboardPath` to the same value:

```typescript
const telescope = createTelescope({ dashboardPath: '/admin/debug' })
app.route('/admin/debug', telescope.dashboard())
```

The middleware uses `dashboardPath` to avoid recording the dashboard's own traffic, and the dashboard uses it to construct its base URL.

### Database queries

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

### Limitations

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

### Custom storage adapters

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

A public dashboard, such as a demo, should also set `dashboard.readOnly: true`, so visitors can read
the entries but not clear them.

A dashboard without auth, such as one on a development machine, should set `dashboard.allowedHosts`
(for example `['localhost', '127.0.0.1']`): a web page that rebinds its own domain to your machine
sends its own hostname, so the dashboard and the MCP endpoint refuse it.

Sensitive headers are redacted by default: `authorization`, `cookie`, `set-cookie`, `x-api-key`, `proxy-authorization`, `x-auth-token`, `x-csrf-token`, `x-xsrf-token`, `private-token`, `x-goog-api-key`, `x-riot-token`, `api-key`, `x-amz-security-token` and `x-vercel-protection-bypass`, plus any header whose name matches `/auth|token|secret|key|cookie|session|signature/i`. `redact.headers` takes names and regular expressions; setting it replaces the defaults, so list any default you still want alongside your own entries.

Body keys `password`, `token`, `secret`, `apikey`, `authorization`, `access_token`, `refresh_token`, `id_token`, `client_secret`, `passwordconfirmation`, `password_confirmation`, `api_key`, `key` and `signature` are redacted at any nesting depth. Redaction is recursive through nested objects and arrays, case-insensitive, and replaces values with `[REDACTED]` rather than deleting them. The same keys are redacted in the query string and fragment of recorded outgoing URLs, along with the password in `user:password@` userinfo. The recorded client IP comes from the redacted headers, so redacting `x-forwarded-for` or `cf-connecting-ip` hides it too.

## Development

Requires Docker only.

```bash
docker compose up --watch
```

This installs the dependencies inside the container (the `prepare` script generates the inlined dashboard bundle and `src/core/version.ts`) and runs the tests in watch mode; saving a file reruns them, and changing `package.json` or `bun.lock` restarts the container. The first run also installs the lefthook hooks of [`@jubstaa/config`](https://github.com/Jubstaaa/configs), which run in the container: ESLint and Prettier on the staged files before each commit, and `typecheck` before each push. If they are missing, install them with `docker compose run --rm dev bunx lefthook install`. CI runs the full checks (format, lint, typecheck, test, knip, jscpd, depcruise and build); run them by hand before a large change with:

```bash
docker compose run --rm dev bun run verify
```

To try the example app on http://localhost:3000 (dashboard at `/telescope`) and fill its dashboard:

```bash
docker compose run --rm -p 127.0.0.1:3000:3000 dev bun run dev:example
bash examples/basic/test-all-endpoints.sh  # in a second terminal: calls every example endpoint
```

## Deployment

release-please opens the release pull request; merging it publishes the package to npm. The demo (`examples/`, `config/`, `.kamal/`) and the dev and CI setup (`.devcontainer/`, `.github/`) never reach the package, so `release-please-config.json` leaves them out of releases; its `exclude-paths` matches folders only, so a change to a root file such as `compose.yaml` still counts.

The live demo is the example app as an image, deployed with [Kamal 2](https://kamal-deploy.org) (`config/deploy.yml`) through the reusable `kamal-deploy` workflow of [deploy-actions](https://github.com/Jubstaaa/deploy-actions), after CI passed for the same commit on main. A pull request builds, scans, pushes and attests the image under its git tree hash. After the squash merge, main finds that image, verifies its provenance, tags it with the main commit SHA and deploys it, so main builds only when the merged tree is new. The deploy job verifies the image of the commit it deploys once more, and Kamal refuses to boot a pulled image whose digest differs. Kamal starts the new container next to the old one and moves kamal-proxy (on 127.0.0.1:3100, which Cloudflare reaches through a Cloudflare Tunnel run by cloudflared on the host) once `/` answers; a container that never becomes healthy leaves the old one serving. A commit that changes nothing the image is built from deploys nothing, and one deploy runs on the droplet at a time. A failed deploy opens a `deploy-failure` issue, which the next successful one closes.

To roll back, run the Deploy workflow with an older commit SHA on main as `version`; its image must carry a provenance attestation from that commit, so only releases deployed by Kamal can be rolled back to.

## License

[MIT](LICENSE)
