import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

import type { McpReader } from './reader.js'

import { version as TELESCOPE_VERSION } from '../version.js'
import { registerTools } from './tools.js'

export function createTelescopeServer(reader: McpReader): McpServer {
    const server = new McpServer({
        name: 'hono-telescope',
        version: TELESCOPE_VERSION,
    })

    registerTools(server, reader)

    return server
}
