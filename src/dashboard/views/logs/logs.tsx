import type { LogResponse } from '@/core/hono/dashboard-api'

import { LogTable } from '@/dashboard/components/log-table'
import { ListPage } from '@/dashboard/components/page'
import { useList } from '@/dashboard/hooks/use-entries'

export const LogList = () => {
    const { data, isLoading, isRefreshing, refetch } =
        useList<LogResponse>('logs')

    return (
        <ListPage onRefresh={refetch} refreshing={isRefreshing} title="Logs">
            <LogTable entries={data} loading={isLoading} />
        </ListPage>
    )
}
