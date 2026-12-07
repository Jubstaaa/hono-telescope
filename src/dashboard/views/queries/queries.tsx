import type { QueryResponse } from '@/core/hono/dashboard-api'

import { ListPage } from '@/dashboard/components/page'
import { QueryTable } from '@/dashboard/components/query-table'
import { useList } from '@/dashboard/hooks/use-entries'

export const QueryList = () => {
    const { data, isLoading, isRefreshing, refetch } =
        useList<QueryResponse>('queries')

    return (
        <ListPage onRefresh={refetch} refreshing={isRefreshing} title="Queries">
            <QueryTable entries={data} loading={isLoading} />
        </ListPage>
    )
}
