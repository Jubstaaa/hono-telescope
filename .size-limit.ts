import { sizeLimit } from '@jubstaa/config/size-limit'

export default sizeLimit({
    core: {
        limit: '28 kB',
        path: [
            'dist/**/*.js',
            '!dist/**/*.test.js',
            '!dist/core/hono/dashboard-assets.js',
        ],
    },
    dashboard: { limit: '230 kB', path: 'dist/core/hono/dashboard-assets.js' },
})
