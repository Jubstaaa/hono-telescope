import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import {
    LATEST_PROTOCOL_VERSION,
    SUPPORTED_PROTOCOL_VERSIONS as SDK_PROTOCOL_VERSIONS,
} from '@modelcontextprotocol/sdk/types.js'

import type { McpReader } from './reader.js'

import { createTelescopeServer } from './server.js'

export const STATELESS_REVISION = '2026-07-28'

export const SUPPORTED_PROTOCOL_VERSIONS = [
    STATELESS_REVISION,
    ...SDK_PROTOCOL_VERSIONS,
]

export const UNSUPPORTED_PROTOCOL_VERSION_CODE = -32_022

const META_VERSION_KEY = 'io.modelcontextprotocol/protocolVersion'
const VERSION_HEADER = 'mcp-protocol-version'

interface Adapted {
    message: Record<string, unknown>
    version: string | undefined
}

type Params = Record<string, unknown>

export async function handleMcpPost(
    request: Request,
    reader: McpReader
): Promise<Response> {
    const text = await request.text()
    const message = parseObject(text)
    const adapted =
        message && typeof message.method === 'string'
            ? adapt(message, request.headers.get(VERSION_HEADER))
            : undefined
    const isCall = message?.id !== undefined && message.id !== null

    if (
        adapted?.version !== undefined &&
        isCall &&
        !SUPPORTED_PROTOCOL_VERSIONS.includes(adapted.version)
    ) {
        return unsupported(adapted)
    }

    const server = createTelescopeServer(reader)
    const transport = new WebStandardStreamableHTTPServerTransport({
        enableJsonResponse: true,
    })

    await server.connect(transport)

    try {
        const response = await transport.handleRequest(
            sdkRequest(
                request,
                adapted ? JSON.stringify(sdkMessage(adapted)) : text
            )
        )

        return adapted ? await restore(response, adapted) : response
    } finally {
        await server.close()
    }
}

function adapt(
    message: Record<string, unknown>,
    header: null | string
): Adapted {
    const params = asParams(message.params)
    const meta = asParams(params._meta)
    const declared = meta[META_VERSION_KEY] ?? params.protocolVersion ?? header
    const version =
        typeof declared === 'string'
            ? declared
            : message.method === 'initialize'
              ? STATELESS_REVISION
              : undefined

    return { message, version }
}

function asParams(value: unknown): Params {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Params)
        : {}
}

function parseObject(text: string): Params | undefined {
    try {
        const parsed: unknown = JSON.parse(text)

        return typeof parsed === 'object' &&
            parsed !== null &&
            !Array.isArray(parsed)
            ? (parsed as Params)
            : undefined
    } catch {
        return undefined
    }
}

async function restore(
    response: Response,
    { message, version }: Adapted
): Promise<Response> {
    if (!response.headers.get('content-type')?.includes('json')) {
        return response
    }

    const body = (await response.json()) as Record<string, unknown>
    const result = body.result

    if (typeof result !== 'object' || result === null) {
        return Response.json(body, { status: response.status })
    }

    const completed =
        message.method === 'tools/list' || message.method === 'tools/call'
            ? { ...result, resultType: 'complete' }
            : message.method === 'initialize'
              ? { ...result, protocolVersion: version }
              : result

    return Response.json(
        { ...body, result: completed },
        { status: response.status }
    )
}

function sdkMessage({ message, version }: Adapted): Record<string, unknown> {
    if (message.method !== 'initialize') {
        return message
    }

    return {
        ...message,
        params: {
            capabilities: {},
            clientInfo: { name: 'unknown', version: '0' },
            ...asParams(message.params),
            protocolVersion: sdkVersion(version),
        },
    }
}

function sdkRequest(request: Request, body: string): Request {
    const headers = new Headers(request.headers)

    headers.set('accept', 'application/json, text/event-stream')
    headers.set('content-type', 'application/json')
    const version = headers.get(VERSION_HEADER)

    if (version) {
        headers.set(VERSION_HEADER, sdkVersion(version))
    }

    return new Request(request.url, { body, headers, method: 'POST' })
}

function sdkVersion(version: string | undefined): string {
    return version === undefined || version === STATELESS_REVISION
        ? LATEST_PROTOCOL_VERSION
        : version
}

function unsupported({ message, version }: Adapted): Response {
    const id = message.id

    return Response.json({
        error: {
            code: UNSUPPORTED_PROTOCOL_VERSION_CODE,
            data: {
                requested: version,
                supported: SUPPORTED_PROTOCOL_VERSIONS,
            },
            message: 'Unsupported protocol version',
        },
        id: typeof id === 'string' || typeof id === 'number' ? id : null,
        jsonrpc: '2.0',
    })
}
