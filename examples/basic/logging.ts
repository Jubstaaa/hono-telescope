import dayjs from 'dayjs'

export const formatDate = (): string =>
    `[${dayjs().format('YYYY-MM-DD HH:mm:ss.SSS')}]`
