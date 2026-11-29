import type { Hono } from 'hono'

import type { Recorder } from '../recorder.js'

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

    app.post('/mcp', c => handleMcpPost(c.req.raw, reader))
}
