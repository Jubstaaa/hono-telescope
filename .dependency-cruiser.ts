import type { IConfiguration } from 'dependency-cruiser'

const TEST_FILE = '[.](?:test|spec)[.]tsx?$'
const PEER_DEPS = 'node_modules/(hono|vitest)/'

const config: IConfiguration = {
    extends: '@jubstaa/config/dist/dependency-cruiser.js',
    forbidden: [
        {
            from: {
                path: '^src/',
                pathNot: [TEST_FILE, '^src/(dashboard|example)/'],
            },
            name: 'not-to-dev-dep',
            severity: 'error',
            to: {
                dependencyTypes: ['npm-dev'],
                dependencyTypesNot: ['type-only'],
                pathNot: ['node_modules/@types/', PEER_DEPS],
            },
        },
        {
            from: {},
            name: 'no-duplicate-dep-types',
            severity: 'error',
            to: {
                dependencyTypesNot: ['type-only'],
                moreThanOneDependencyType: true,
                pathNot: PEER_DEPS,
            },
        },
    ],
}

export default config
