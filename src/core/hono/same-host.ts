import type { Context } from 'hono'

export function sameHost(origin: string, c: Context): boolean {
    if (!URL.canParse(origin)) {
        return false
    }

    return new URL(origin).host === new URL(c.req.url).host
}
