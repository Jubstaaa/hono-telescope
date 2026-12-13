import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { ErrorCode } from '@modelcontextprotocol/sdk/types.js'
import { Hono } from 'hono'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { alsContext } from '../context/als-context.js'
import { Recorder } from '../recorder.js'
import { memoryStorage } from '../storage/memory-storage.js'
import { version as TELESCOPE_VERSION } from '../version.js'
import {
    STATELESS_REVISION,
    SUPPORTED_PROTOCOL_VERSIONS,
    UNSUPPORTED_PROTOCOL_VERSION_CODE,
} from './revision.js'
import { mountMcp } from './routes.js'

function build() {
    const recorder = new Recorder(memoryStorage(), alsContext())
    const app = new Hono()

    mountMcp(app, recorder)

    return { app, recorder }
}

const post = (app: Hono, body: unknown, headers: Record<string, string> = {}) =>
    app.request('/mcp', {
        body: typeof body === 'string' ? body : JSON.stringify(body),
        headers,
        method: 'POST',
    })

describe('protocol revisions', () => {
    it('assumes the newest revision for an initialize that declares none', async () => {
        const { app } = build()

        const response = await post(app, {
            id: 1,
            jsonrpc: '2.0',
            method: 'initialize',
            params: {},
        })

        expect(await response.json()).toMatchObject({
            id: 1,
            result: {
                capabilities: { tools: {} },
                protocolVersion: STATELESS_REVISION,
                serverInfo: { name: 'hono-telescope' },
            },
        })
    })

    it('echoes every supported revision back from initialize', async () => {
        const { app } = build()

        for (const version of SUPPORTED_PROTOCOL_VERSIONS) {
            const response = await post(app, {
                id: 1,
                jsonrpc: '2.0',
                method: 'initialize',
                params: { protocolVersion: version },
            })

            expect(await response.json()).toMatchObject({
                result: { protocolVersion: version },
            })
        }
    })

    it('accepts a version declared only in the MCP-Protocol-Version header', async () => {
        const { app } = build()

        const response = await post(
            app,
            { id: 2, jsonrpc: '2.0', method: 'tools/list' },
            { 'MCP-Protocol-Version': STATELESS_REVISION }
        )

        expect(response.status).toBe(200)
        expect(await response.json()).toMatchObject({
            result: { resultType: 'complete' },
        })
    })

    it('rejects an unsupported version in the header with the supported list', async () => {
        const { app } = build()

        const response = await post(
            app,
            { id: 3, jsonrpc: '2.0', method: 'tools/list' },
            { 'MCP-Protocol-Version': '1900-01-01' }
        )

        expect(await response.json()).toMatchObject({
            error: {
                code: UNSUPPORTED_PROTOCOL_VERSION_CODE,
                data: {
                    requested: '1900-01-01',
                    supported: SUPPORTED_PROTOCOL_VERSIONS,
                },
            },
            id: 3,
        })
    })

    it('still accepts a notification that declares an unsupported version', async () => {
        const { app } = build()

        const response = await post(app, {
            jsonrpc: '2.0',
            method: 'notifications/initialized',
            params: {
                _meta: {
                    'io.modelcontextprotocol/protocolVersion': '1900-01-01',
                },
            },
        })

        expect(response.status).toBe(202)
    })

    it('serves a client that sends neither an Accept nor a Content-Type header', async () => {
        const { app } = build()

        const response = await post(app, {
            id: 4,
            jsonrpc: '2.0',
            method: 'ping',
        })

        expect(await response.json()).toMatchObject({ id: 4, result: {} })
    })

    it('answers a parse error without a request id', async () => {
        const { app } = build()

        const response = await post(app, '{ not json')

        expect(await response.json()).toMatchObject({
            error: { code: ErrorCode.ParseError },
            id: null,
        })
    })

    it('adds resultType to tool results, errors included', async () => {
        const { app } = build()

        const response = await post(app, {
            id: 5,
            jsonrpc: '2.0',
            method: 'tools/call',
            params: { arguments: { id: 'nope' }, name: 'request_detail' },
        })

        expect(await response.json()).toMatchObject({
            result: { isError: true, resultType: 'complete' },
        })
    })
})

describe('the official client', () => {
    it('lists and calls tools over the Streamable HTTP transport', async () => {
        const { app, recorder } = build()

        await recorder.record('log', { level: 1, message: 'hello' })
        const client = new Client({ name: 'test', version: '0.0.0' })

        await client.connect(
            new StreamableHTTPClientTransport(new URL('http://localhost/mcp'), {
                fetch: async (input, init) =>
                    app.request(
                        input instanceof Request ? input : String(input),
                        init
                    ),
            })
        )

        const { tools } = await client.listTools()
        const stats = await client.callTool({ arguments: {}, name: 'stats' })

        expect(tools).toHaveLength(5)
        expect(stats.structuredContent).toMatchObject({ logs: { total: 1 } })
        expect(client.getServerVersion()).toMatchObject({
            name: 'hono-telescope',
            version: TELESCOPE_VERSION,
        })
        await client.close()
    })
})

describe('TELESCOPE_VERSION', () => {
    it('matches the published package version', () => {
        const pkg = JSON.parse(
            readFileSync(
                new URL('../../../package.json', import.meta.url),
                'utf-8'
            )
        ) as { version: string }

        expect(TELESCOPE_VERSION).toBe(pkg.version)
    })
})
