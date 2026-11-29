import { Tag } from 'antd'

import {
    formatDuration,
    getDurationColor,
    getExceptionClassName,
    getLevelColor,
    getLevelName,
    getMethodColor,
    getStatusColor,
    TAG_COLORS,
} from '../format'

interface DurationTagProps {
    slowAt?: number
    value: number
    warnAt?: number
}

export function DurationTag({
    slowAt = 1000,
    value,
    warnAt = 300,
}: DurationTagProps) {
    return (
        <Tag color={getDurationColor(value, warnAt, slowAt)}>
            {formatDuration(value)}
        </Tag>
    )
}

export function ExceptionTag({ classNum }: { classNum: number }) {
    return <Tag color={TAG_COLORS.error}>{getExceptionClassName(classNum)}</Tag>
}

export function LevelTag({ level }: { level: number }) {
    return <Tag color={getLevelColor(level)}>{getLevelName(level)}</Tag>
}

export function MethodTag({ method }: { method: string }) {
    return <Tag color={getMethodColor(method)}>{method}</Tag>
}

export function StatusTag({ status }: { status: number }) {
    return <Tag color={getStatusColor(status)}>{status}</Tag>
}
