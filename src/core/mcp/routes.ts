import type { Hono } from 'hono'

import type { Recorder } from '../recorder.js'

import { sameHost } from '../hono/same-host.js'
import { createMcpReader } from './reader.js'
import { handleMcpPost } from './revision.js'

export function mountMcp(app: Hono, recorder: Recorder): void {
    const reader = createMcpReader(recorder)

    app.on(['GET', 'DELETE'], '/mcp', c =>
        c.json(
            { error: 'Method Not Allowed. This endpoint accepts POST only.' },
            405
        )
    )

    app.post('/mcp', async c => {
        const origin = c.req.header('origin')

        if (origin !== undefined && !sameHost(origin, c)) {
            return c.json(
                { error: 'Cross-origin requests are not allowed.' },
                403
            )
        }

        return await handleMcpPost(c.req.raw, reader)
    })
}
