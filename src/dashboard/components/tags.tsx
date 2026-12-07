import type { ReactNode } from 'react'

import { Badge } from '@/dashboard/components/ui/badge'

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

export function ColorTag({
    children,
    color,
}: {
    children: ReactNode
    color: string
}) {
    if (color === 'default') {
        return <Badge variant="outline">{children}</Badge>
    }

    return (
        <Badge className="text-white" style={{ backgroundColor: color }}>
            {children}
        </Badge>
    )
}

export function DurationTag({
    slowAt = 1000,
    value,
    warnAt = 300,
}: DurationTagProps) {
    return (
        <ColorTag color={getDurationColor(value, warnAt, slowAt)}>
            {formatDuration(value)}
        </ColorTag>
    )
}

export function ExceptionTag({ classNum }: { classNum: number }) {
    return (
        <ColorTag color={TAG_COLORS.error}>
            {getExceptionClassName(classNum)}
        </ColorTag>
    )
}

export function LevelTag({ level }: { level: number }) {
    return (
        <ColorTag color={getLevelColor(level)}>{getLevelName(level)}</ColorTag>
    )
}

export function MethodTag({ method }: { method: string }) {
    return <ColorTag color={getMethodColor(method)}>{method}</ColorTag>
}

export function StatusTag({ status }: { status: number }) {
    return <ColorTag color={getStatusColor(status)}>{status}</ColorTag>
}
