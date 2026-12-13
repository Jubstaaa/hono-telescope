import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { describe, expect, it } from 'vitest'

import type { McpReader } from './reader.js'

import { alsContext } from '../context/als-context.js'
import { ExceptionClass } from '../entries.js'
import { Recorder } from '../recorder.js'
import { memoryStorage } from '../storage/memory-storage.js'
import { createMcpReader } from './reader.js'
import { createTelescopeServer } from './server.js'
import { TOOL_NAMES } from './tools.js'

async function connect(reader?: McpReader) {
    const recorder = new Recorder(memoryStorage(), alsContext())
    const server = createTelescopeServer(reader ?? createMcpReader(recorder))
    const [clientTransport, serverTransport] =
        InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'test', version: '0.0.0' })

    await Promise.all([
        server.connect(serverTransport),
        client.connect(clientTransport),
    ])

    return { client, recorder }
}

const textOf = (result: unknown) =>
    (result as { content: { text: string }[] }).content[0]!.text

describe('tool definitions', () => {
    it('documents every input parameter, so a client never sees a bare schema', async () => {
        const { client } = await connect()
        const { tools } = await client.listTools()

        for (const tool of tools) {
            const properties = tool.inputSchema.properties as Record<
                string,
                { description?: string }
            >

            for (const [parameter, schema] of Object.entries(properties)) {
                expect(
                    schema.description,
                    `${tool.name}.${parameter} has no description`
                ).toBeTruthy()
            }
        }
    })

    it('annotates every tool as read-only and closed-world', async () => {
        const { client } = await connect()
        const { tools } = await client.listTools()

        for (const tool of tools) {
            expect(tool.annotations, tool.name).toEqual({
                openWorldHint: false,
                readOnlyHint: true,
            })
        }
    })

    it('declares the five read-only tools', async () => {
        const { client } = await connect()
        const { tools } = await client.listTools()

        expect(tools.map(tool => tool.name)).toEqual([...TOOL_NAMES])
    })

    it('gives every tool a title, a description and a closed object input schema', async () => {
        const { client } = await connect()
        const { tools } = await client.listTools()

        for (const tool of tools) {
            expect(tool.title?.length).toBeGreaterThan(0)
            expect(tool.description?.length).toBeGreaterThan(0)
            expect(tool.inputSchema).toMatchObject({
                additionalProperties: false,
                type: 'object',
            })
        }
    })

    it('keeps the advertised bounds and defaults of the list tools', async () => {
        const { client } = await connect()
        const { tools } = await client.listTools()
        const schema = (name: string) =>
            tools.find(tool => tool.name === name)!.inputSchema.properties

        expect(schema('recent_exceptions')).toMatchObject({
            limit: { default: 5, maximum: 50, minimum: 1, type: 'integer' },
        })
        expect(schema('recent_requests')).toMatchObject({
            limit: { default: 20, maximum: 100, minimum: 1, type: 'integer' },
            minDuration: { type: 'number' },
            minStatus: { type: 'integer' },
            status: { type: 'integer' },
            uriContains: { type: 'string' },
        })
        expect(schema('slow_queries')).toMatchObject({
            limit: { default: 10, maximum: 100, minimum: 1, type: 'integer' },
            minMs: { default: 0, minimum: 0, type: 'number' },
        })
    })

    it('exposes no tool that mutates', async () => {
        const { client } = await connect()
        const { tools } = await client.listTools()

        expect(tools.map(tool => tool.name).join(' ')).not.toMatch(
            /clear|delete|record|write/
        )
    })
})

describe('tool calls', () => {
    it('reports an unknown tool as an error result', async () => {
        const { client } = await connect()

        const result = await client.callTool({ arguments: {}, name: 'nope' })

        expect(result.isError).toBe(true)
        expect(textOf(result)).toContain('nope')
    })

    it('returns content and structuredContent that agree', async () => {
        const { client } = await connect()

        const result = await client.callTool({ arguments: {}, name: 'stats' })

        expect(JSON.parse(textOf(result))).toEqual(result.structuredContent)
        expect(result.structuredContent).toMatchObject({ logs: { total: 0 } })
        expect(result.isError).toBeUndefined()
    })

    it('applies the default limit for recent_exceptions', async () => {
        const { client, recorder } = await connect()

        for (let i = 0; i < 8; i += 1) {
            await recorder.record('exception', {
                class: ExceptionClass.ERROR,
                message: `e${i}`,
                trace: 't',
            })
        }

        const result = await client.callTool({
            arguments: {},
            name: 'recent_exceptions',
        })

        expect(
            (result.structuredContent as { exceptions: unknown[] }).exceptions
        ).toHaveLength(5)
    })

    it.each([
        ['a non-integer limit', 'recent_exceptions', { limit: 1.5 }],
        ['a zero limit', 'recent_exceptions', { limit: 0 }],
        ['a limit above the max', 'recent_exceptions', { limit: 51 }],
        ['a non-number status', 'recent_requests', { status: 'x' }],
        ['a non-string uriContains', 'recent_requests', { uriContains: 5 }],
        ['a missing id', 'request_detail', {}],
        ['a non-string id', 'request_detail', { id: 5 }],
        ['a negative minMs', 'slow_queries', { minMs: -1 }],
        ['an unknown argument', 'stats', { extra: true }],
    ])('rejects %s as invalid input', async (_label, name, args) => {
        const { client } = await connect()

        const result = await client.callTool({ arguments: args, name })

        expect(result.isError).toBe(true)
        expect(textOf(result)).toContain('Input validation error')
    })

    it('returns isError rather than throwing for an unknown request id', async () => {
        const { client } = await connect()

        const result = await client.callTool({
            arguments: { id: 'missing' },
            name: 'request_detail',
        })

        expect(result.isError).toBe(true)
        expect(result.structuredContent).toEqual({
            error: 'No incoming request recorded with id missing',
        })
    })

    it('returns isError when the reader throws', async () => {
        const reader = {
            ...createMcpReader(new Recorder(memoryStorage(), alsContext())),
            stats: () => Promise.reject(new Error('storage exploded')),
        }
        const { client } = await connect(reader)

        const result = await client.callTool({ arguments: {}, name: 'stats' })

        expect(result.isError).toBe(true)
        expect(result.structuredContent).toEqual({ error: 'storage exploded' })
        expect(textOf(result)).toContain('storage exploded')
    })
})
