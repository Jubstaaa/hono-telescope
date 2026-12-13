import { parseArgs } from 'node:util'

export type ParsedStdioArgs =
    { args: StdioArgs; ok: true } | { message: string; ok: false }

interface StdioArgs {
    headers: Record<string, string>
    url: string
}

const HEADER_SHAPE = "expected 'Name: value'"

const failure = (message: string): ParsedStdioArgs => ({ message, ok: false })

export function parseStdioArgs(
    argv: string[],
    env: Record<string, string | undefined>
): ParsedStdioArgs {
    let values: { header?: string[]; url?: string }

    try {
        ;({ values } = parseArgs({
            args: argv,
            options: {
                header: { multiple: true, type: 'string' },
                url: { type: 'string' },
            },
            strict: true,
        }))
    } catch (error) {
        return failure(error instanceof Error ? error.message : String(error))
    }

    const headers = collectHeaders([
        env.TELESCOPE_HEADER,
        ...(values.header ?? []),
    ])

    if (typeof headers === 'string') {
        return failure(headers)
    }

    const url = checkUrl(values.url ?? env.TELESCOPE_URL)

    if (url.problem !== undefined) {
        return failure(url.problem)
    }

    return { args: { headers, url: url.value }, ok: true }
}

function addHeader(
    headers: Record<string, string>,
    raw: string
): string | undefined {
    const separator = raw.indexOf(':')
    const name =
        separator === -1 ? '' : raw.slice(0, separator).trim().toLowerCase()
    const value = raw.slice(separator + 1).trim()

    if (name.length === 0 || value.length === 0) {
        return `invalid header "${raw}", ${HEADER_SHAPE}`
    }

    headers[name] = value

    return undefined
}

function checkUrl(
    url: string | undefined
): { problem: string; value?: never } | { problem?: never; value: string } {
    if (url === undefined || url.length === 0) {
        return {
            problem:
                'no telescope endpoint given: pass --url or set TELESCOPE_URL',
        }
    }

    let parsed: URL

    try {
        parsed = new URL(url)
    } catch {
        return { problem: `could not parse the url "${url}"` }
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return {
            problem: `the url "${url}" must start with http:// or https://`,
        }
    }

    return { value: url }
}

function collectHeaders(
    raws: (string | undefined)[]
): Record<string, string> | string {
    const headers: Record<string, string> = {}

    for (const raw of raws) {
        if (raw === undefined) {
            continue
        }

        const problem = addHeader(headers, raw)

        if (problem !== undefined) {
            return problem
        }
    }

    return headers
}
