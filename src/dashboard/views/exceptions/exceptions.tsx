import type { ExceptionResponse } from '@/core/hono/dashboard-api'

import { ExceptionTable } from '@/dashboard/components/exception-table'
import { ListPage } from '@/dashboard/components/page'
import { useList } from '@/dashboard/hooks/use-entries'

export const ExceptionList = () => {
    const { data, isLoading, isRefreshing, refetch } =
        useList<ExceptionResponse>('exceptions')

    return (
        <ListPage
            onRefresh={refetch}
            refreshing={isRefreshing}
            title="Exceptions">
            <ExceptionTable entries={data} loading={isLoading} />
        </ListPage>
    )
}
