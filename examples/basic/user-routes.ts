import type { Hono } from 'hono'

import type { DatabaseManager, User } from './database.js'

import { formatDate } from './logging.js'

const registerGetApiUsers = (app: Hono, db: DatabaseManager): void => {
    app.get('/api/users', async c => {
        console.log(`${formatDate()} GET /api/users`)

        try {
            const users = db.getAllUsers()
            const count = db.getUserCount()

            return c.json({
                data: users,
                meta: {
                    count: users.length,
                    total: count,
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
                    error: 'Failed to fetch users',
                    success: false,
                },
                500
            )
        }
    })
}

const registerGetApiUsersId = (app: Hono, db: DatabaseManager): void => {
    app.get('/api/users/:id', async c => {
        console.log(
            `${formatDate()} GET /api/users/:id - ID: ${c.req.param('id')}`
        )

        try {
            const id = parseInt(c.req.param('id'))

            if (Number.isNaN(id)) {
                return c.json(
                    {
                        error: 'Invalid user ID',
                        success: false,
                    },
                    400
                )
            }

            const user = db.getUserById(id)

            if (!user) {
                return c.json(
                    {
                        error: 'User not found',
                        success: false,
                    },
                    404
                )
            }

            return c.json({
                data: user,
                success: true,
            })
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Failed to fetch user',
                    success: false,
                },
                500
            )
        }
    })
}

const registerPostApiUsers = (app: Hono, db: DatabaseManager): void => {
    app.post('/api/users', async c => {
        console.log(`${formatDate()} POST /api/users`)

        try {
            const body = await c.req.json<Partial<User>>()

            if (!body.name || !body.email) {
                return c.json(
                    {
                        error: 'Name and email fields are required',
                        success: false,
                    },
                    400
                )
            }

            const existingUser = db.getUserByEmail(body.email)

            if (existingUser) {
                return c.json(
                    {
                        error: 'This email address is already in use',
                        success: false,
                    },
                    409
                )
            }

            const newUser = db.createUser({
                email: body.email,
                name: body.name,
                phone: body.phone,
                username: body.username ?? '',
                website: body.website,
            })

            return c.json(
                {
                    data: newUser,
                    message: 'User created successfully',
                    success: true,
                },
                201
            )
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Failed to create user',
                    success: false,
                },
                500
            )
        }
    })
}

const registerPutApiUsersId = (app: Hono, db: DatabaseManager): void => {
    app.put('/api/users/:id', async c => {
        console.log(
            `${formatDate()} PUT /api/users/:id - ID: ${c.req.param('id')}`
        )

        try {
            const id = parseInt(c.req.param('id'))
            const body = await c.req.json<Partial<User>>()

            if (Number.isNaN(id)) {
                return c.json(
                    {
                        error: 'Invalid user ID',
                        success: false,
                    },
                    400
                )
            }

            if (body.email) {
                const existingUser = db.getUserByEmail(body.email)

                if (existingUser && existingUser.id !== id) {
                    return c.json(
                        {
                            error: 'This email address is already in use',
                            success: false,
                        },
                        409
                    )
                }
            }

            const updatedUser = db.updateUser(id, body)

            if (!updatedUser) {
                return c.json(
                    {
                        error: 'User not found',
                        success: false,
                    },
                    404
                )
            }

            return c.json({
                data: updatedUser,
                message: 'User updated successfully',
                success: true,
            })
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Failed to update user',
                    success: false,
                },
                500
            )
        }
    })
}

const registerDeleteApiUsersId = (app: Hono, db: DatabaseManager): void => {
    app.delete('/api/users/:id', async c => {
        console.log(
            `${formatDate()} DELETE /api/users/:id - ID: ${c.req.param('id')}`
        )

        try {
            const id = parseInt(c.req.param('id'))

            if (Number.isNaN(id)) {
                return c.json(
                    {
                        error: 'Invalid user ID',
                        success: false,
                    },
                    400
                )
            }

            const deleted = db.deleteUser(id)

            if (!deleted) {
                return c.json(
                    {
                        error: 'User not found',
                        success: false,
                    },
                    404
                )
            }

            return c.json({
                message: 'User deleted successfully',
                success: true,
            })
        } catch (error) {
            return c.json(
                {
                    details:
                        error instanceof Error
                            ? error.message
                            : 'Unknown error',
                    error: 'Failed to delete user',
                    success: false,
                },
                500
            )
        }
    })
}

export const registerUserRoutes = (app: Hono, db: DatabaseManager): void => {
    registerGetApiUsers(app, db)
    registerGetApiUsersId(app, db)
    registerPostApiUsers(app, db)
    registerPutApiUsersId(app, db)
    registerDeleteApiUsersId(app, db)
}
