import { describe, expect, it } from 'vitest'

import { DEFAULT_REDACT_BODY_KEYS, DEFAULT_REDACT_HEADERS } from '../config.js'
import { redactBody, redactHeaders, redactUrl } from './redact.js'

describe('redactHeaders', () => {
    it('redacts case-insensitively and leaves others alone', () => {
        const result = redactHeaders(
            { accept: 'json', Authorization: 'Bearer x' },
            ['authorization']
        )

        expect(result).toEqual({ accept: 'json', Authorization: '[REDACTED]' })
    })

    it('does not mutate the input', () => {
        const headers = { authorization: 'Bearer x' }

        redactHeaders(headers, ['authorization'])

        expect(headers.authorization).toBe('Bearer x')
    })

    it('preserves literal __proto__ header name', () => {
        const headers = JSON.parse('{"__proto__":"value","other":"header"}')
        const result = redactHeaders(headers, ['password'])

        expect(Object.getOwnPropertyNames(result)).toContain('__proto__')
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    })
})

describe('redactBody', () => {
    it('redacts matching keys at any depth', () => {
        const result = redactBody({ user: { name: 'n', password: 'p' } }, [
            'password',
        ])

        expect(result).toEqual({ user: { name: 'n', password: '[REDACTED]' } })
    })

    it('walks arrays', () => {
        const result = redactBody({ users: [{ token: 't' }] }, ['token'])

        expect(result).toEqual({ users: [{ token: '[REDACTED]' }] })
    })

    it('matches keys case-insensitively', () => {
        expect(redactBody({ apiKey: 'k' }, ['apikey'])).toEqual({
            apiKey: '[REDACTED]',
        })
    })

    it('keeps the shape by replacing rather than deleting', () => {
        const result = redactBody({ password: 'p' }, ['password']) as Record<
            string,
            unknown
        >

        expect(Object.keys(result)).toEqual(['password'])
    })

    it('passes primitives and null through', () => {
        expect(redactBody('plain', ['password'])).toBe('plain')
        expect(redactBody(null, ['password'])).toBeNull()
    })

    it('returns a deep copy with empty key list', () => {
        const input = { user: { name: 'Alice', password: 'secret' } }
        const result = redactBody(input, [])

        expect(result).toEqual(input)
        expect(result).not.toBe(input)
        expect((result as Record<string, unknown>).user).not.toBe(input.user)

        ;(result as Record<string, unknown>).user = { name: 'Bob' }
        expect(input.user.name).toBe('Alice')
    })

    it('preserves literal __proto__ key', () => {
        const input = JSON.parse('{"__proto__":{"a":1},"b":2}')
        const result = redactBody(input, ['password'])

        expect(Object.keys(result as Record<string, unknown>)).toContain(
            '__proto__'
        )
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    })

    it('redacts common token keys with the default lists', () => {
        const body = redactBody(
            { auth: { access_token: 'a', passwordConfirmation: 'p' } },
            [...DEFAULT_REDACT_BODY_KEYS]
        )
        const headers = redactHeaders({ 'X-Auth-Token': 't' }, [
            ...DEFAULT_REDACT_HEADERS,
        ])

        expect(body).toEqual({
            auth: {
                access_token: '[REDACTED]',
                passwordConfirmation: '[REDACTED]',
            },
        })
        expect(headers).toEqual({ 'X-Auth-Token': '[REDACTED]' })
    })

    it('redacts vendor token headers and anything matching the default pattern', () => {
        const headers = redactHeaders(
            {
                'accept': 'json',
                'Private-Token': 'p',
                'x-amz-security-token': 's',
                'X-Goog-Api-Key': 'g',
                'x-hub-signature-256': 'h',
                'x-session-id': 'i',
                'x-vercel-protection-bypass': 'v',
            },
            [...DEFAULT_REDACT_HEADERS]
        )

        expect(headers).toEqual({
            'accept': 'json',
            'Private-Token': '[REDACTED]',
            'x-amz-security-token': '[REDACTED]',
            'X-Goog-Api-Key': '[REDACTED]',
            'x-hub-signature-256': '[REDACTED]',
            'x-session-id': '[REDACTED]',
            'x-vercel-protection-bypass': '[REDACTED]',
        })
    })

    it('matches every header with a global regex, not every other one', () => {
        const headers = redactHeaders(
            { 'x-one-token': 'a', 'x-two-token': 'b' },
            [/token/g]
        )

        expect(headers).toEqual({
            'x-one-token': '[REDACTED]',
            'x-two-token': '[REDACTED]',
        })
    })
})

describe('redactUrl', () => {
    const keys = [...DEFAULT_REDACT_BODY_KEYS]

    it('redacts sensitive query values and keeps the rest byte for byte', () => {
        expect(
            redactUrl(
                'https://api.test/v1/items?q=a+b%20c&key=AIza123&API_KEY=x&page=2',
                keys
            )
        ).toBe(
            'https://api.test/v1/items?q=a+b%20c&key=[REDACTED]&API_KEY=[REDACTED]&page=2'
        )
    })

    it('redacts a relative URL without throwing', () => {
        expect(redactUrl('/path?access_token=t&x=1', keys)).toBe(
            '/path?access_token=[REDACTED]&x=1'
        )
    })

    it('redacts the password in userinfo and token pairs in the fragment', () => {
        expect(
            redactUrl(
                'https://user:pa55@host.test/cb#access_token=t&state=s',
                keys
            )
        ).toBe(
            'https://user:[REDACTED]@host.test/cb#access_token=[REDACTED]&state=s'
        )
    })

    it('returns a URL without a query unchanged', () => {
        expect(redactUrl('https://host.test:8080/a@b', keys)).toBe(
            'https://host.test:8080/a@b'
        )
    })

    it('keeps a pair whose name is not valid percent-encoding', () => {
        expect(
            redactUrl('https://host.test/?%E0%A4%A=1&signature=s', keys)
        ).toBe('https://host.test/?%E0%A4%A=1&signature=[REDACTED]')
    })
})
