import dayjs from 'dayjs'

export const formatDate = (): string => {
    return `[${dayjs().format('YYYY-MM-DD HH:mm:ss.SSS')}]`
}
