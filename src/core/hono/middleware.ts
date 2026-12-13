import type { Context, MiddlewareHandler } from 'hono'

import { Buffer } from 'node:buffer'
import { randomUUID } from 'node:crypto'

import type { ResolvedConfig } from '../config.js'
import type { Recorder } from '../recorder.js'

import {
    captureResponseBody,
    declaredOverflow,
    isCapturableContentType,
    parseJsonBody,
} from '../capture/capture-body.js'
import { redactBody, redactHeaders } from '../capture/redact.js'
import { getExceptionClassCode } from '../exception-class.js'

const IGNORED_STATIC_EXTENSIONS = [
    '.js',
    '.css',
    '.svg',
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.webp',
    '.woff',
    '.woff2',
    '.ttf',
    '.eot',
    '.ico',
    '.map',
    '.html',
    '.xml',
    '.json',
    '.txt',
    '.md',
    '.csv',
    '.xls',
    '.xlsx',
    '.pdf',
    '.doc',
    '.docx',
] as const

interface RecordedCall {
    base: {
        headers: Record<string, unknown>
        ip_address: string
        method: string
        payload: Record<string, unknown>
        uri: string
        user_agent: string
    }
    recorder: Recorder
    requestId: string
    startTime: number
}

export function createMiddleware(
    recorder: Recorder,
    config: ResolvedConfig
): MiddlewareHandler {
    return async (c, next) => {
        if (shouldIgnore(c.req.path, config)) {
            await next()

            return
        }

        const startTime = Date.now()
        const requestId = randomUUID()
        const headers = redactHeaders(c.req.header(), config.redact.headers)
        const payload = await readRequestBody(c, config)

        const base = {
            headers,
            ip_address: clientIp(headers),
            method: c.req.method,
            payload,
            uri: c.req.path,
            user_agent: c.req.header('user-agent') ?? 'unknown',
        }

        const call = { base, recorder, requestId, startTime }

        return config.context.run(
            { method: c.req.method, requestId, startTime, uri: c.req.path },
            async () => {
                try {
                    await next()
                } catch (error) {
                    await recordFailure(call, error)
                    throw error
                }

                await recordResponse(call, c, config)
            }
        )
    }
}

async function readRequestBody(
    c: Context,
    config: ResolvedConfig
): Promise<Record<string, unknown>> {
    if (!config.capture.requestBody) {
        return {}
    }

    const contentType = c.req.header('content-type') ?? null
    const isForm = contentType?.includes('x-www-form-urlencoded') ?? false

    if (!isCapturableContentType(contentType) && !isForm) {
        return {}
    }

    const overflow = declaredOverflow(
        c.req.header('content-length'),
        config.capture.maxBodySize
    )

    if (overflow) {
        return overflow
    }

    try {
        const copy = c.req.raw.clone()
        const body = isForm
            ? Object.fromEntries(new URLSearchParams(await copy.text()))
            : await readTextBody(copy, c, config)

        return (redactBody(body, config.redact.bodyKeys) ?? {}) as Record<
            string,
            unknown
        >
    } catch {
        return {}
    }
}

async function readTextBody(
    copy: Request,
    c: Context,
    config: ResolvedConfig
): Promise<unknown> {
    const text = await copy.text()

    if (text === '') {
        return {}
    }

    const size = Buffer.byteLength(text)

    if (size > config.capture.maxBodySize) {
        return { size, truncated: true }
    }

    if (!(c.req.header('content-type') ?? '').toLowerCase().includes('json')) {
        return { body: text }
    }

    return parseJsonBody(text, 'body')
}

function recordException(
    recorder: Recorder,
    error: Error,
    base: { method: string; uri: string },
    requestId: string
): Promise<string> {
    return recorder.record('exception', {
        class: getExceptionClassCode(error.constructor.name),
        context: { method: base.method, uri: base.uri },
        message: error.message,
        parent_id: requestId,
        trace: error.stack ?? '',
    })
}

let reportedRecordingFailure = false

function clientIp(headers: Record<string, unknown>): string {
    const value = headers['cf-connecting-ip'] ?? headers['x-forwarded-for']

    return typeof value === 'string' ? value : 'unknown'
}

async function recordFailure(
    { base, recorder, requestId, startTime }: RecordedCall,
    error: unknown
): Promise<void> {
    if (error instanceof Error) {
        await safely(recordException(recorder, error, base, requestId))
    }

    await safely(
        recorder.record(
            'incoming_request',
            {
                ...base,
                duration: Date.now() - startTime,
                response: {},
                response_headers: {},
                response_status: 500,
            },
            requestId
        )
    )
}

async function recordResponse(
    { base, recorder, requestId, startTime }: RecordedCall,
    c: Context,
    config: ResolvedConfig
): Promise<void> {
    if (c.error) {
        await safely(recordException(recorder, c.error, base, requestId))
    }

    const response = c.res

    let capturedResponse: Record<string, unknown>

    try {
        capturedResponse =
            (await captureResponseBody(
                response,
                config.capture,
                config.redact.bodyKeys
            )) ?? {}
    } catch {
        capturedResponse = { error: 'response capture failed' }
    }

    await safely(
        recorder.record(
            'incoming_request',
            {
                ...base,
                duration: Date.now() - startTime,
                response: capturedResponse,
                response_headers: responseHeadersOf(response, config),
                response_status: response.status,
            },
            requestId
        )
    )
}

function responseHeadersOf(
    response: Response,
    config: ResolvedConfig
): Record<string, unknown> {
    const headers: Record<string, unknown> = {}

    response.headers.forEach((value, key) => {
        headers[key] = value
    })

    return redactHeaders(headers, config.redact.headers)
}

async function safely(work: Promise<unknown>): Promise<void> {
    try {
        await work
    } catch (error) {
        if (reportedRecordingFailure) {
            return
        }

        reportedRecordingFailure = true
        console.error('[telescope] recording failed:', error)
    }
}

function shouldIgnore(path: string, config: ResolvedConfig): boolean {
    if (config.ignorePaths.some(ignored => path.startsWith(ignored))) {
        return true
    }

    if (config.ignoreStaticAssets) {
        const lowered = path.toLowerCase()

        return IGNORED_STATIC_EXTENSIONS.some(extension =>
            lowered.endsWith(extension)
        )
    }

    return false
}
