const DEFAULT_BASE = '/telescope'

export const DASHBOARD_BASE = (): string =>
    document.querySelector<HTMLMetaElement>('meta[name="telescope-base"]')
        ?.content ?? DEFAULT_BASE

export const DASHBOARD_READ_ONLY = (): boolean =>
    document.querySelector<HTMLMetaElement>('meta[name="telescope-read-only"]')
        ?.content === 'true'
