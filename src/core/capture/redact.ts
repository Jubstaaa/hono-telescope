import type { HeaderMatcher } from '../config.js'

const REDACTED = '[REDACTED]'

export function redactBody(value: unknown, keys: string[]): unknown {
    const lowered = new Set(keys.map(key => key.toLowerCase()))

    const walk = (input: unknown): unknown => {
        if (Array.isArray(input)) {
            return input.map(walk)
        }

        if (input !== null && typeof input === 'object') {
            const result: Record<string, unknown> = {}

            for (const [key, nested] of Object.entries(
                input as Record<string, unknown>
            )) {
                const finalValue = lowered.has(key.toLowerCase())
                    ? REDACTED
                    : walk(nested)

                Object.defineProperty(result, key, {
                    configurable: true,
                    enumerable: true,
                    value: finalValue,
                    writable: true,
                })
            }

            return result
        }

        return input
    }

    return walk(value)
}

export function redactHeaders(
    headers: Record<string, unknown>,
    keys: readonly HeaderMatcher[]
): Record<string, unknown> {
    if (keys.length === 0) {
        return { ...headers }
    }

    const matches = headerMatcher(keys)
    const result: Record<string, unknown> = {}

    for (const [key, value] of Object.entries(headers)) {
        const finalValue = matches(key) ? REDACTED : value

        Object.defineProperty(result, key, {
            configurable: true,
            enumerable: true,
            value: finalValue,
            writable: true,
        })
    }

    return result
}

export function redactUrl(uri: string, keys: readonly string[]): string {
    const lowered = new Set(keys.map(key => key.toLowerCase()))
    const hashStart = uri.indexOf('#')
    const beforeHash = hashStart === -1 ? uri : uri.slice(0, hashStart)
    const hash = hashStart === -1 ? undefined : uri.slice(hashStart + 1)
    const queryStart = beforeHash.indexOf('?')
    const base =
        queryStart === -1 ? beforeHash : beforeHash.slice(0, queryStart)
    const query =
        queryStart === -1 ? undefined : beforeHash.slice(queryStart + 1)

    return (
        redactUserinfo(base) +
        (query === undefined ? '' : `?${redactPairs(query, lowered)}`) +
        (hash === undefined ? '' : `#${redactPairs(hash, lowered)}`)
    )
}

function decodeName(name: string): string {
    try {
        return decodeURIComponent(name.replaceAll('+', ' '))
    } catch {
        return name
    }
}

function headerMatcher(
    keys: readonly HeaderMatcher[]
): (name: string) => boolean {
    const names = new Set<string>()
    const patterns: RegExp[] = []

    for (const key of keys) {
        if (typeof key === 'string') {
            names.add(key.toLowerCase())
        } else {
            patterns.push(
                new RegExp(key.source, key.flags.replaceAll(/[gy]/g, ''))
            )
        }
    }

    return name =>
        names.has(name.toLowerCase()) ||
        patterns.some(pattern => pattern.test(name))
}

function redactPairs(source: string, lowered: Set<string>): string {
    return source
        .split('&')
        .map(pair => {
            const equals = pair.indexOf('=')

            if (equals === -1) {
                return pair
            }

            const name = decodeName(pair.slice(0, equals))

            return lowered.has(name.toLowerCase())
                ? `${pair.slice(0, equals)}=${REDACTED}`
                : pair
        })
        .join('&')
}

function redactUserinfo(base: string): string {
    return base.replace(
        /^([a-z][\d+.a-z-]*:\/\/[^/@:]*:)[^/@]*@/i,
        `$1${REDACTED}@`
    )
}
