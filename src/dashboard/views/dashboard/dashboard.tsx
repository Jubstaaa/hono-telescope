import {
    DatabaseIcon,
    DownloadIcon,
    FileTextIcon,
    OctagonAlertIcon,
    UploadIcon,
} from 'lucide-react'
import { Link } from 'react-router'

import { ErrorAlert, PageTitle } from '@/dashboard/components/page'
import { Button } from '@/dashboard/components/ui/button'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/dashboard/components/ui/card'
import { Skeleton } from '@/dashboard/components/ui/skeleton'
import { TAG_COLORS } from '@/dashboard/format'
import { useStats } from '@/dashboard/hooks/use-entries'

const statsCards = [
    {
        color: TAG_COLORS.blue,
        icon: DownloadIcon,
        key: 'incomingRequests' as const,
        path: '/incoming-requests',
        title: 'Incoming Requests',
    },
    {
        color: TAG_COLORS.cyan,
        icon: UploadIcon,
        key: 'outgoingRequests' as const,
        path: '/outgoing-requests',
        title: 'Outgoing Requests',
    },
    {
        color: TAG_COLORS.error,
        icon: OctagonAlertIcon,
        key: 'exceptions' as const,
        path: '/exceptions',
        title: 'Exceptions',
    },
    {
        color: TAG_COLORS.success,
        icon: DatabaseIcon,
        key: 'queries' as const,
        path: '/queries',
        title: 'Queries',
    },
    {
        color: TAG_COLORS.warning,
        icon: FileTextIcon,
        key: 'logs' as const,
        path: '/logs',
        title: 'Logs',
    },
]

export const Dashboard = () => {
    const { data: stats, error, isLoading, refetch } = useStats()

    if (error) {
        return (
            <ErrorAlert
                action={
                    <Button onClick={refetch} size="sm" variant="outline">
                        Retry
                    </Button>
                }
                description={
                    error instanceof Error
                        ? error.message
                        : 'Failed to load dashboard data'
                }
                title="Error Loading Dashboard"
            />
        )
    }

    return (
        <div className="flex flex-col gap-6">
            <PageTitle>Dashboard</PageTitle>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
                {statsCards.map(stat => (
                    <Link className="group block" key={stat.key} to={stat.path}>
                        <Card className="group-hover:ring-foreground/20 h-full transition-shadow group-hover:shadow-md">
                            <CardHeader>
                                <CardTitle className="text-muted-foreground truncate text-sm font-normal">
                                    {stat.title}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {isLoading ? (
                                    <Skeleton className="h-8 w-16" />
                                ) : (
                                    <div
                                        className="flex items-center gap-2 text-xl font-semibold sm:text-2xl"
                                        style={{ color: stat.color }}>
                                        <stat.icon className="size-5" />
                                        {stats?.[stat.key].total ?? 0}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
        </div>
    )
}
