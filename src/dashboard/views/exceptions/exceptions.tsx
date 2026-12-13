import type { ExceptionResponse } from '@/core/hono/dashboard-api'

import { ExceptionTable } from '@/dashboard/components/exception-table'
import { ListPage } from '@/dashboard/components/page'
import { useList } from '@/dashboard/hooks/use-entries'

export const ExceptionList = () => {
    const { data, isLoading, isRefreshing, refetch } =
        useList<ExceptionResponse>('exceptions')

    return (
        <ListPage
            refreshing={isRefreshing}
            title="Exceptions"
            onRefresh={refetch}>
            <ExceptionTable entries={data} loading={isLoading} />
        </ListPage>
    )
}
