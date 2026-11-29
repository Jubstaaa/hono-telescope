import type { AxiosError } from 'axios'
import type { Hono } from 'hono'

import axios from 'axios'

import type { DatabaseManager } from './database.js'

import { formatDate } from './logging.js'

const registerPostApiImportUsers = (app: Hono, db: DatabaseManager): void => {
    app.post('/api/import-users', async c => {
        console.log(`${formatDate()} POST /api/import-users`)
        try {
            const response = await fetch(
                'https://jsonplaceholder.typicode.com/users'
            )
            const externalUsers = await response.json()

            const importedUsers = []
            const errors = []

            for (const externalUser of externalUsers) {
                try {
                    const existingUser = db.getUserByEmail(externalUser.email)
                    if (existingUser) {
                        errors.push(`${externalUser.email} already exists`)
                        continue
                    }

                    const newUser = db.createUser({
                        email: externalUser.email,
                        name: externalUser.name,
                        phone: externalUser.phone,
                        username: externalUser.username,
                        website: externalUser.website,
                    })

                    importedUsers.push(newUser)
                } catch (error) {
                    errors.push(
                        `${externalUser.email}: ${error instanceof Error ? error.message : 'Unknown error'}`
                    )
                }
            }

            return c.json({
                data: {
                    errors: errors,
                    imported: importedUsers,
                    importedCount: importedUsers.length,
                    totalFetched: externalUsers.length,
                },
                message: `${importedUsers.length} users imported successfully`,
                success: true,
            })
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Failed to import users',
                    success: false,
                },
                500
            )
        }
    })
}

const registerPostApiDbError = (app: Hono, db: DatabaseManager): void => {
    app.post('/api/db-error', c => {
        console.log(`${formatDate()} POST /api/db-error`)

        const email = 'duplicate@telescope.demo'
        if (!db.getUserByEmail(email)) {
            db.createUser({
                email,
                name: 'Telescope Demo',
                username: 'telescope-demo',
            })
        }

        try {
            db.createUser({
                email,
                name: 'Telescope Demo',
                username: 'telescope-demo',
            })

            return c.json(
                {
                    error: 'expected a UNIQUE violation and did not get one',
                    success: false,
                },
                500
            )
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Insert rejected by the UNIQUE constraint, on purpose',
                    note: 'The failing INSERT is recorded as a failed query. Nothing threw out of the handler, so this request has no exception entry — find it with recent_requests({ minStatus: 400 }).',
                    success: false,
                },
                409
            )
        }
    })
}

const registerPostApiWebhook = (app: Hono): void => {
    app.post('/api/webhook', async c => {
        console.log(`${formatDate()} POST /api/webhook`)

        const response = await fetch(
            'https://jsonplaceholder.typicode.com/posts',
            {
                body: JSON.stringify({
                    title: 'telescope',
                    token: 'super-secret-token',
                    userId: 1,
                }),
                headers: { 'content-type': 'application/json' },
                method: 'POST',
            }
        )

        return c.json({
            data: await response.json(),
            note: 'The outgoing entry records this request payload, with `token` redacted.',
            success: true,
            upstream_status: response.status,
        })
    })
}

const registerGetApiAxiosTest = (app: Hono): void => {
    app.get('/api/axios-test', async c => {
        console.log(`${formatDate()} GET /api/axios-test`)
        try {
            const getResponse = await axios.get(
                'https://jsonplaceholder.typicode.com/posts/1'
            )

            const postResponse = await axios.post(
                'https://jsonplaceholder.typicode.com/posts',
                {
                    body: 'Testing axios interceptor functionality',
                    title: 'Hono Telescope Test',
                    userId: 1,
                }
            )

            let errorResponse = null
            try {
                await axios.get(
                    'https://jsonplaceholder.typicode.com/posts/999999'
                )
            } catch (error: unknown) {
                const axiosError =
                    error instanceof Error ? error : new Error(String(error))
                errorResponse = {
                    message: axiosError.message,
                    status:
                        (error as AxiosError).response?.status ?? 'No response',
                }
            }

            return c.json({
                message: 'Axios tests completed',
                note: 'Check Telescope dashboard for outgoing request logs',
                results: {
                    error: errorResponse,
                    get: {
                        dataSize: JSON.stringify(getResponse.data).length,
                        status: getResponse.status,
                        title: getResponse.data.title,
                    },
                    post: {
                        id: postResponse.data.id,
                        status: postResponse.status,
                        title: postResponse.data.title,
                    },
                },
                success: true,
            })
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Axios test failed',
                    success: false,
                },
                500
            )
        }
    })
}

const registerGetApiMixedClientsTest = (app: Hono): void => {
    app.get('/api/mixed-clients-test', async c => {
        console.log(`${formatDate()} GET /api/mixed-clients-test`)
        try {
            const results = []

            const fetchStart = Date.now()
            const fetchResponse = await fetch(
                'https://jsonplaceholder.typicode.com/users/1'
            )
            const fetchData = await fetchResponse.json()
            const fetchDuration = Date.now() - fetchStart

            results.push({
                client: 'fetch',
                dataPreview: fetchData.name,
                duration: `${fetchDuration}ms`,
                method: 'GET',
                status: fetchResponse.status,
                url: 'https://jsonplaceholder.typicode.com/users/1',
            })

            const axiosStart = Date.now()
            const axiosResponse = await axios.get(
                'https://jsonplaceholder.typicode.com/users/2'
            )
            const axiosDuration = Date.now() - axiosStart

            results.push({
                client: 'axios',
                dataPreview: axiosResponse.data.name,
                duration: `${axiosDuration}ms`,
                method: 'GET',
                status: axiosResponse.status,
                url: 'https://jsonplaceholder.typicode.com/users/2',
            })

            const axiosPostResponse = await axios.post(
                'https://jsonplaceholder.typicode.com/posts',
                {
                    body: 'bar',
                    createdWith: 'Hono Telescope mixed clients test',
                    timestamp: new Date().toISOString(),
                    title: 'foo',
                    userId: 1,
                }
            )

            results.push({
                client: 'axios',
                dataPreview: `POST created: id ${axiosPostResponse.data.id}`,
                duration: 'N/A',
                method: 'POST',
                status: axiosPostResponse.status,
                url: 'https://jsonplaceholder.typicode.com/posts',
            })

            return c.json({
                message: 'Mixed HTTP clients test completed',
                note: 'Check Telescope dashboard to see both fetch and axios requests tracked separately',
                results,
                success: true,
            })
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Mixed clients test failed',
                    success: false,
                },
                500
            )
        }
    })
}

export const registerClientRoutes = (app: Hono, db: DatabaseManager): void => {
    registerPostApiImportUsers(app, db)
    registerPostApiDbError(app, db)
    registerPostApiWebhook(app)
    registerGetApiAxiosTest(app)
    registerGetApiMixedClientsTest(app)
}
