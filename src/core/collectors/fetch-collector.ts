import type { HeaderMatcher } from '../config.js'
import type { Recorder } from '../recorder.js'
import type { Collector } from './collector.js'

import {
    captureOutgoingPayload,
    captureResponseBody,
} from '../capture/capture-body.js'
import { redactHeaders, redactUrl } from '../capture/redact.js'
import {
    DEFAULT_MAX_BODY_SIZE,
    DEFAULT_REDACT_BODY_KEYS,
    DEFAULT_REDACT_HEADERS,
} from '../config.js'

export interface FetchCollectorOptions {
    maxBodySize?: number
    redactBodyKeys?: string[]
    redactHeaders?: HeaderMatcher[]
}

interface FetchSettings {
    maxBodySize: number
    redactBodyKeys: string[]
    redactKeys: HeaderMatcher[]
}

export function fetchCollector(options: FetchCollectorOptions = {}): Collector {
    const settings: FetchSettings = {
        maxBodySize: options.maxBodySize ?? DEFAULT_MAX_BODY_SIZE,
        redactBodyKeys: options.redactBodyKeys ?? [...DEFAULT_REDACT_BODY_KEYS],
        redactKeys: options.redactHeaders ?? [...DEFAULT_REDACT_HEADERS],
    }
    let installed = false

    let uninstall = () => {}

    return {
        install(recorder: Recorder) {
            if (installed) {
                return uninstall
            }

            installed = true

            const original = globalThis.fetch
            const patched = recordingFetch(original, recorder, settings)

            Object.assign(patched, original)
            globalThis.fetch = patched as typeof fetch

            uninstall = () => {
                if (!installed) {
                    return
                }

                installed = false
                globalThis.fetch = original
            }

            return uninstall
        },

        name: 'fetch',
    }
}

function capturePayload(
    input: RequestInfo | URL,
    init: RequestInit | undefined,
    requestHeaders: Record<string, unknown>,
    settings: FetchSettings
): Record<string, unknown> {
    try {
        return captureOutgoingPayload(
            input instanceof Request ? undefined : init?.body,
            typeof requestHeaders['content-type'] === 'string'
                ? requestHeaders['content-type']
                : null,
            settings.maxBodySize,
            settings.redactBodyKeys
        )
    } catch {
        return {}
    }
}

async function captureReply(
    response: Response,
    settings: FetchSettings
): Promise<Record<string, unknown>> {
    try {
        return (
            (await captureResponseBody(
                response,
                {
                    maxBodySize: settings.maxBodySize,
                    requestBody: false,
                    responseBody: true,
                },
                settings.redactBodyKeys
            )) ?? {}
        )
    } catch {
        return { error: 'response capture failed' }
    }
}

function headersOf(
    input: RequestInfo | URL,
    init: RequestInit | undefined,
    keys: HeaderMatcher[]
): Record<string, unknown> {
    try {
        const source =
            init?.headers !== undefined
                ? new Headers(init.headers)
                : input instanceof Request
                  ? input.headers
                  : new Headers()

        const headers: Record<string, unknown> = {}

        source.forEach((value, key) => {
            headers[key] = value
        })

        return redactHeaders(headers, keys)
    } catch {
        return {}
    }
}

function recordingFetch(
    original: typeof fetch,
    recorder: Recorder,
    settings: FetchSettings
) {
    return async (
        input: RequestInfo | URL,
        init?: RequestInit
    ): Promise<Response> => {
        const startTime = Date.now()
        const headers = headersOf(input, init, settings.redactKeys)
        const call = {
            headers,
            method:
                init?.method ??
                (input instanceof Request ? input.method : 'GET'),
            payload: capturePayload(input, init, headers, settings),
            uri: redactUrl(urlOf(input), settings.redactBodyKeys),
        }

        try {
            const response = await original(input, init)
            const captured = await captureReply(response, settings)

            void recorder
                .record('outgoing_request', {
                    ...call,
                    duration: Date.now() - startTime,
                    response: captured,
                    response_headers: responseHeadersOf(
                        response,
                        settings.redactKeys
                    ),
                    response_status: response.status,
                })
                .catch(() => undefined)

            return response
        } catch (error) {
            void recorder
                .record('outgoing_request', {
                    ...call,
                    duration: Date.now() - startTime,
                    response: {
                        error:
                            error instanceof Error
                                ? error.message
                                : String(error),
                    },
                    response_headers: {},
                    response_status: 0,
                })
                .catch(() => undefined)

            throw error
        }
    }
}

function responseHeadersOf(
    response: Response,
    keys: HeaderMatcher[]
): Record<string, unknown> {
    const headers: Record<string, unknown> = {}

    response.headers.forEach((value, key) => {
        headers[key] = value
    })

    return redactHeaders(headers, keys)
}

function urlOf(input: RequestInfo | URL): string {
    if (typeof input === 'string') {
        return input
    }

    if (input instanceof URL) {
        return input.toString()
    }

    return input.url
}
