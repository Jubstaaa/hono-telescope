import axios from 'axios'
import { Hono } from 'hono'

import { DEFAULT_REDACT_HEADERS } from '@/core/config.js'
import { createTelescope, memoryStorage } from '@/index.js'

import { registerClientRoutes } from './client-routes.js'
import { DatabaseManager } from './database.js'
import { formatDate } from './logging.js'
import { registerUserRoutes } from './user-routes.js'

;(globalThis as unknown as Record<string, unknown>).axios = axios

const app = new Hono()

const telescope = createTelescope({
    capture: { maxBodySize: 8192 },
    dashboard: { auth: false, readOnly: true },
    enabled: true,
    ignorePaths: ['/up', '/.well-known'],
    redact: {
        headers: [
            ...DEFAULT_REDACT_HEADERS,
            'cf-connecting-ip',
            'cf-ipcountry',
            'cf-ray',
            'true-client-ip',
            'x-forwarded-for',
            'x-real-ip',
        ],
    },
    storage: memoryStorage({ maxEntries: 100 }),
})

app.use('*', telescope.middleware())
app.route('/telescope', telescope.dashboard())

app.get('/up', c => c.text('ok'))

const db = new DatabaseManager('example.db', database =>
    telescope.instrumentBunSqlite(database)
)

app.get('/', c => {
    console.log(`${formatDate()} GET /`)

    return c.json({
        endpoints: {
            external: {
                'POST /api/import-users': 'Import users from JSONPlaceholder',
                'POST /api/webhook':
                    'Outgoing POST whose payload is recorded and redacted',
            },
            failures: {
                'GET /api/error':
                    'Throws, recorded as an exception under its request',
                'POST /api/db-error':
                    'Deliberate UNIQUE violation, recorded as a failed query',
            },
            telescope: '/telescope - Dashboard',
            users: {
                'DELETE /api/users/:id': 'Delete user',
                'GET /api/users': 'List all users',
                'GET /api/users/:id': 'Get specific user',
                'POST /api/users': 'Create new user',
                'PUT /api/users/:id': 'Update user',
            },
        },
        message: 'Hono Telescope Example - Real Database!',
        timestamp: new Date().toISOString(),
    })
})

app.get('/api/error', _ => {
    console.log(`${formatDate()} GET /api/error`)
    throw new Error('Test error - Database connection lost!')
})

app.get('/api/slow', async c => {
    console.log(`${formatDate()} GET /api/slow`)
    await new Promise(resolve => setTimeout(resolve, 2000))

    const users = db.getAllUsers()

    return c.json({
        duration: '2 seconds',
        message: 'Slow query completed',
        userCount: users.length,
    })
})

registerUserRoutes(app, db)
registerClientRoutes(app, db)

const port = parseInt(process.env.PORT || '3000')

export default {
    fetch: app.fetch,
    idleTimeout: 60,
    port,
}
