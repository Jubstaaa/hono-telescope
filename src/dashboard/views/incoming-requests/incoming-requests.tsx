import type { IncomingRequestResponse } from '@/core/hono/dashboard-api'

import { ListPage } from '@/dashboard/components/page'
import { IncomingRequestTable } from '@/dashboard/components/request-table'
import { useList } from '@/dashboard/hooks/use-entries'

export const IncomingRequestList = () => {
    const { data, isLoading, isRefreshing, refetch } =
        useList<IncomingRequestResponse>('incoming-requests')

    return (
        <ListPage
            onRefresh={refetch}
            refreshing={isRefreshing}
            title="Incoming Requests">
            <IncomingRequestTable entries={data} loading={isLoading} />
        </ListPage>
    )
}
