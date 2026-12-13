import { describe, expect, it } from 'vitest'

import type { CaptureConfig } from '../config.js'

import {
    captureOutgoingPayload,
    captureResponseBody,
    declaredOverflow,
    isCapturableContentType,
    parseJsonBody,
    readCappedText,
} from './capture-body.js'

const capture: CaptureConfig = {
    maxBodySize: 20,
    requestBody: true,
    responseBody: true,
}

describe('isCapturableContentType', () => {
    it('accepts json and text', () => {
        expect(isCapturableContentType('application/json; charset=utf-8')).toBe(
            true
        )
        expect(isCapturableContentType('application/problem+json')).toBe(true)
        expect(isCapturableContentType('text/plain')).toBe(true)
    })

    it('rejects absent, binary and event-stream types', () => {
        expect(isCapturableContentType(null)).toBe(false)
        expect(isCapturableContentType('application/octet-stream')).toBe(false)
        expect(isCapturableContentType('image/png')).toBe(false)
        expect(isCapturableContentType('text/event-stream')).toBe(false)
    })
})

describe('readCappedText', () => {
    it('reads a short body whole', async () => {
        const response = new Response('hello')

        expect(await readCappedText(response.body, 20)).toEqual({
            text: 'hello',
            truncated: false,
        })
    })

    it('stops at the cap and reports truncation', async () => {
        const response = new Response('x'.repeat(50))
        const result = await readCappedText(response.body, 20)

        expect(result.truncated).toBe(true)
        expect(result.text.length).toBeLessThanOrEqual(20)
    })

    it('does not report truncation when body is exactly maxBytes (single chunk)', async () => {
        const text = 'x'.repeat(20)
        const response = new Response(text)

        const result = await readCappedText(response.body, 20)

        expect(result.truncated).toBe(false)
        expect(result.text).toBe(text)
    })

    it('does not report truncation when body is exactly maxBytes (split chunks)', async () => {
        const chunk1 = new Uint8Array(10)

        chunk1.fill(120)
        const chunk2 = new Uint8Array(10)

        chunk2.fill(120)

        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(chunk1)
                controller.enqueue(chunk2)
                controller.close()
            },
        })

        const result = await readCappedText(stream, 20)

        expect(result.truncated).toBe(false)
        expect(result.text).toBe('x'.repeat(20))
    })

    it('reports truncation when body exceeds maxBytes by one byte', async () => {
        const text = 'x'.repeat(21)
        const response = new Response(text)

        const result = await readCappedText(response.body, 20)

        expect(result.truncated).toBe(true)
        expect(result.text.length).toBe(20)
        expect(result.text).toBe('x'.repeat(20))
    })
})

describe('captureResponseBody', () => {
    it('parses a JSON body with no content-length', async () => {
        const response = new Response(JSON.stringify({ ok: true }), {
            headers: { 'content-type': 'application/json' },
        })

        expect(await captureResponseBody(response, capture, [])).toEqual({
            ok: true,
        })
    })

    it('wraps non-JSON text under a `response` key', async () => {
        const response = new Response('plain text', {
            headers: { 'content-type': 'text/plain' },
        })

        expect(await captureResponseBody(response, capture, [])).toEqual({
            response: 'plain text',
        })
    })

    it('skips an event stream without reading it', async () => {
        const response = new Response('data: 1\n\n', {
            headers: { 'content-type': 'text/event-stream' },
        })

        expect(await captureResponseBody(response, capture, [])).toBeUndefined()
        expect(response.bodyUsed).toBe(false)
    })

    it('reports metadata only when content-length exceeds the cap', async () => {
        const response = new Response('x'.repeat(50), {
            headers: { 'content-length': '50', 'content-type': 'text/plain' },
        })

        expect(await captureResponseBody(response, capture, [])).toEqual({
            size: 50,
            truncated: true,
        })
        expect(response.bodyUsed).toBe(false)
    })

    it('reports metadata only for an oversize body read without a declared content-length, dropping the secret fragment', async () => {
        const secret = 'eyJhbGciOi.SECRET'
        const bodyText = JSON.stringify({
            filler: 'x'.repeat(200),
            token: secret,
        })
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(new TextEncoder().encode(bodyText))
                controller.close()
            },
        })
        const response = new Response(stream, {
            headers: { 'content-type': 'application/json' },
        })

        expect(response.headers.get('content-length')).toBeNull()

        const result = await captureResponseBody(
            response,
            { ...capture, maxBodySize: 20 },
            ['token']
        )

        expect(result).toEqual({ size: 20, truncated: true })
        expect(JSON.stringify(result)).not.toContain(secret)
    })

    it('returns undefined when response capture is disabled', async () => {
        const response = new Response('hi', {
            headers: { 'content-type': 'text/plain' },
        })

        expect(
            await captureResponseBody(
                response,
                { ...capture, responseBody: false },
                []
            )
        ).toBeUndefined()
    })

    it('skips a chunked streaming response without reading it', async () => {
        const response = new Response('chunk', {
            headers: {
                'content-type': 'text/plain',
                'transfer-encoding': 'chunked',
            },
        })

        expect(await captureResponseBody(response, capture, [])).toBeUndefined()
        expect(response.bodyUsed).toBe(false)
    })

    it('redacts the configured body keys at any depth', async () => {
        const response = new Response(
            JSON.stringify({ token: 'jwt', user: { password: 'hunter2' } }),
            {
                headers: { 'content-type': 'application/json' },
            }
        )

        const roomy: CaptureConfig = { ...capture, maxBodySize: 1024 }

        expect(
            await captureResponseBody(response, roomy, ['token', 'password'])
        ).toEqual({
            token: '[REDACTED]',
            user: { password: '[REDACTED]' },
        })
    })

    it('parses JSON body of exactly maxBodySize bytes', async () => {
        const body = JSON.stringify({ data: 'x'.repeat(9) })

        expect(new TextEncoder().encode(body).byteLength).toBe(
            capture.maxBodySize
        )

        const response = new Response(body, {
            headers: { 'content-type': 'application/json' },
        })

        const result = await captureResponseBody(response, capture, [])

        expect(result).toEqual({ data: 'xxxxxxxxx' })
    })
})

describe('declaredOverflow', () => {
    it('reports a declared length above the cap', () => {
        expect(declaredOverflow('500', 100)).toEqual({
            size: 500,
            truncated: true,
        })
    })

    it('ignores a missing, malformed or small length', () => {
        expect(declaredOverflow(null, 100)).toBeUndefined()
        expect(declaredOverflow(undefined, 100)).toBeUndefined()
        expect(declaredOverflow('abc', 100)).toBeUndefined()
        expect(declaredOverflow('100', 100)).toBeUndefined()
    })
})

describe('parseJsonBody', () => {
    it('returns a JSON object as is', () => {
        expect(parseJsonBody('{"a":1}', 'body')).toEqual({ a: 1 })
    })

    it('wraps a JSON array or scalar under the given key', () => {
        expect(parseJsonBody('[1]', 'body')).toEqual({ body: [1] })
        expect(parseJsonBody('null', 'response')).toEqual({ response: null })
    })

    it('wraps text that is not JSON under the given key', () => {
        expect(parseJsonBody('nope', 'response')).toEqual({ response: 'nope' })
    })
})

describe('captureOutgoingPayload', () => {
    const keys = ['password']

    it('redacts the fields of a JSON object body', () => {
        expect(
            captureOutgoingPayload(
                '{"user":"a","password":"x"}',
                'application/json',
                1000,
                keys
            )
        ).toEqual({ password: '[REDACTED]', user: 'a' })
    })

    it('wraps a non-JSON text body and a malformed JSON body', () => {
        expect(
            captureOutgoingPayload('hello', 'text/plain', 1000, keys)
        ).toEqual({ body: 'hello' })
        expect(
            captureOutgoingPayload('{oops', 'application/json', 1000, keys)
        ).toEqual({ body: '{oops' })
    })

    it('reads URL-encoded params and skips binary content types', () => {
        expect(
            captureOutgoingPayload(
                new URLSearchParams({ a: '1', password: 'x' }),
                null,
                1000,
                keys
            )
        ).toEqual({ a: '1', password: '[REDACTED]' })
        expect(captureOutgoingPayload('x', 'image/png', 1000, keys)).toEqual({})
    })

    it('reports the size instead of a body over the cap', () => {
        expect(
            captureOutgoingPayload('x'.repeat(50), 'text/plain', 10, keys)
        ).toEqual({ size: 50, truncated: true })
    })

    it('reads only the bytes of a typed-array view, not its whole backing buffer', () => {
        const encoder = new TextEncoder()
        const json = encoder.encode('{"password":"hunter2"}')
        const before = encoder.encode('Bearer OTHER-SECRET-1')
        const after = encoder.encode('Bearer OTHER-SECRET-2')
        const backing = new ArrayBuffer(
            before.byteLength + json.byteLength + after.byteLength
        )
        const bytes = new Uint8Array(backing)

        bytes.set(before, 0)
        bytes.set(json, before.byteLength)
        bytes.set(after, before.byteLength + json.byteLength)
        const view = new Uint8Array(backing, before.byteLength, json.byteLength)

        expect(
            captureOutgoingPayload(view, 'application/json', 1000, keys)
        ).toEqual({ password: '[REDACTED]' })
        expect(
            captureOutgoingPayload(view, 'text/plain', json.byteLength, keys)
        ).toEqual({ body: '{"password":"hunter2"}' })
    })
})
