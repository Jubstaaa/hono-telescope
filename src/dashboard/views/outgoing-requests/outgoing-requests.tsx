import type { OutgoingRequestResponse } from '@/core/hono/dashboard-api'

import { ListPage } from '@/dashboard/components/page'
import { OutgoingRequestTable } from '@/dashboard/components/request-table'
import { useList } from '@/dashboard/hooks/use-entries'

export const OutgoingRequestList = () => {
    const { data, isLoading, isRefreshing, refetch } =
        useList<OutgoingRequestResponse>('outgoing-requests')

    return (
        <ListPage
            onRefresh={refetch}
            refreshing={isRefreshing}
            title="Outgoing Requests">
            <OutgoingRequestTable entries={data} loading={isLoading} />
        </ListPage>
    )
}
