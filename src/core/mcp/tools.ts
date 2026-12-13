import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'

import { z } from 'zod'

import type { McpReader } from './reader.js'

export const TOOL_NAMES = [
    'recent_exceptions',
    'recent_requests',
    'request_detail',
    'slow_queries',
    'stats',
] as const

const READ_ONLY = { openWorldHint: false, readOnlyHint: true }

const limit = (max: number, fallback: number, description: string) =>
    z.number().int().min(1).max(max).default(fallback).describe(description)

const ok = (structuredContent: object, isError?: true): CallToolResult => ({
    content: [{ text: JSON.stringify(structuredContent), type: 'text' }],
    structuredContent: { ...structuredContent },
    ...(isError === undefined ? {} : { isError }),
})

const guarded =
    <Args>(run: (args: Args) => Promise<object>) =>
    async (args: Args): Promise<CallToolResult> => {
        try {
            return ok(await run(args))
        } catch (error) {
            return ok(
                {
                    error:
                        error instanceof Error ? error.message : String(error),
                },
                true
            )
        }
    }

export function registerTools(server: McpServer, reader: McpReader): void {
    registerRecentExceptions(server, reader)
    registerRecentRequests(server, reader)
    registerRequestDetail(server, reader)
    registerSlowQueries(server, reader)
    registerStats(server, reader)
}

function registerRecentExceptions(server: McpServer, reader: McpReader): void {
    server.registerTool(
        'recent_exceptions',
        {
            annotations: READ_ONLY,
            description:
                "The most recent exceptions, each with the request that produced it and that request's logs, queries and outgoing calls. Start here when something failed.",
            inputSchema: z
                .object({
                    limit: limit(
                        50,
                        5,
                        'How many exceptions to return, most recent first.'
                    ),
                })
                .strict(),
            title: 'Recent exceptions',
        },
        guarded(args => reader.recentExceptions(args.limit))
    )
}

function registerRecentRequests(server: McpServer, reader: McpReader): void {
    server.registerTool(
        'recent_requests',
        {
            annotations: READ_ONLY,
            description:
                'Recent incoming requests with child counts. Filter with minStatus: 400 to find failures that returned an error status without throwing.',
            inputSchema: z
                .object({
                    limit: limit(
                        100,
                        20,
                        'How many requests to return, most recent first.'
                    ),
                    minDuration: z
                        .number()
                        .optional()
                        .describe(
                            'Only requests that took at least this many milliseconds.'
                        ),
                    minStatus: z
                        .number()
                        .int()
                        .optional()
                        .describe('Inclusive lower bound on response status'),
                    status: z
                        .number()
                        .int()
                        .optional()
                        .describe('Exact response status'),
                    uriContains: z
                        .string()
                        .optional()
                        .describe(
                            'Case-sensitive substring the request path must contain.'
                        ),
                })
                .strict(),
            title: 'Recent requests',
        },
        guarded(args => reader.recentRequests(args))
    )
}

function registerRequestDetail(server: McpServer, reader: McpReader): void {
    server.registerTool(
        'request_detail',
        {
            annotations: READ_ONLY,
            description:
                'One request in full — headers, payload, response body — with every log, query, exception and outgoing call recorded inside it. Nothing is truncated. Reach for it once a list tool has narrowed the search to one request.',
            inputSchema: z
                .object({
                    id: z
                        .string()
                        .describe(
                            'An incoming request id: the `id` of a recent_requests result, or the `request.id` attached to a recent_exceptions or slow_queries result.'
                        ),
                })
                .strict(),
            title: 'Request detail',
        },
        guarded(async ({ id }) => {
            const detail = await reader.requestDetail(id)

            if (detail === null) {
                throw new Error(`No incoming request recorded with id ${id}`)
            }

            return detail
        })
    )
}

function registerSlowQueries(server: McpServer, reader: McpReader): void {
    server.registerTool(
        'slow_queries',
        {
            annotations: READ_ONLY,
            description:
                'Recent database queries sorted slowest first, each with the request it ran in. Use request_detail on that request to see everything else it did.',
            inputSchema: z
                .object({
                    limit: limit(
                        100,
                        10,
                        'How many queries to return, slowest first.'
                    ),
                    minMs: z
                        .number()
                        .min(0)
                        .default(0)
                        .describe(
                            'Only queries that took at least this many milliseconds.'
                        ),
                })
                .strict(),
            title: 'Slow queries',
        },
        guarded(args => reader.slowQueries(args))
    )
}

function registerStats(server: McpServer, reader: McpReader): void {
    server.registerTool(
        'stats',
        {
            annotations: READ_ONLY,
            description:
                'How many entries of each type Telescope is holding right now. The counts cover what is still retained: the oldest entries are dropped once storage reaches maxEntries. Read it first to see whether there is anything to look at, then drill in with recent_exceptions or recent_requests.',
            inputSchema: z.object({}).strict(),
            title: 'Telemetry counts',
        },
        guarded(() => reader.stats())
    )
}
