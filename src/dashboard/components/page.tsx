import type { ReactNode } from 'react'

import { cn } from 'cn'
import { AlertCircleIcon, RefreshCwIcon } from 'lucide-react'
import { Link } from 'react-router'

import {
    Alert,
    AlertAction,
    AlertDescription,
    AlertTitle,
} from '@/dashboard/components/ui/alert'
import { Button } from '@/dashboard/components/ui/button'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/dashboard/components/ui/card'
import { Spinner } from '@/dashboard/components/ui/spinner'

export function CodeText({ children }: { children: ReactNode }) {
    return (
        <pre className="font-mono text-[13px] whitespace-pre-wrap break-words">
            {children}
        </pre>
    )
}

export function DescriptionItem({
    children,
    label,
    wide = false,
}: {
    children: ReactNode
    label: string
    wide?: boolean
}) {
    return (
        <div
            className={cn(
                'grid grid-cols-[8rem_1fr] border-b last:border-b-0',
                wide && 'md:col-span-2'
            )}>
            <dt className="bg-muted/50 text-muted-foreground border-r px-4 py-3 text-sm">
                {label}
            </dt>
            <dd className="min-w-0 px-4 py-3 text-sm break-words">
                {children}
            </dd>
        </div>
    )
}

export function DescriptionList({ children }: { children: ReactNode }) {
    return (
        <dl className="grid overflow-hidden rounded-lg border md:grid-cols-2">
            {children}
        </dl>
    )
}

export function DetailPage({
    children,
    title,
}: {
    children: ReactNode
    title: string
}) {
    return (
        <div className="flex flex-col gap-6">
            <PageTitle>{title}</PageTitle>
            {children}
        </div>
    )
}

export function ErrorAlert({
    action,
    description,
    title = 'Error',
}: {
    action?: ReactNode
    description: ReactNode
    title?: string
}) {
    return (
        <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>{title}</AlertTitle>
            <AlertDescription>{description}</AlertDescription>
            {action ? <AlertAction>{action}</AlertAction> : null}
        </Alert>
    )
}

export function ListPage({
    children,
    onRefresh,
    refreshing,
    title,
}: {
    children: ReactNode
    onRefresh: () => void
    refreshing: boolean
    title: string
}) {
    return (
        <div className="flex flex-col gap-6">
            <PageTitle
                action={
                    <Button
                        disabled={refreshing}
                        onClick={onRefresh}
                        variant="outline">
                        {refreshing ? <Spinner /> : <RefreshCwIcon />}
                        Refresh
                    </Button>
                }>
                {title}
            </PageTitle>
            {children}
        </div>
    )
}

export function PageTitle({
    action,
    children,
}: {
    action?: ReactNode
    children: ReactNode
}) {
    return (
        <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold tracking-tight">
                {children}
            </h1>
            {action}
        </div>
    )
}

export function ParentLink({
    children,
    id,
}: {
    children: ReactNode
    id: string
}) {
    return (
        <Link
            className="text-primary underline underline-offset-4"
            to={`/incoming-requests/${id}`}>
            {children}
        </Link>
    )
}

export function TitledCard({
    children,
    title,
}: {
    children: ReactNode
    title: string
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    )
}
