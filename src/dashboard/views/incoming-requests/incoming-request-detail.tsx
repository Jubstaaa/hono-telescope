import { useParams } from 'react-router'

import type { IncomingRequestDetailResponse } from '@/core/hono/dashboard-api'

import { ExceptionTable } from '@/dashboard/components/exception-table'
import { JsonCard } from '@/dashboard/components/json-viewer'
import Loader from '@/dashboard/components/loader'
import { LogTable } from '@/dashboard/components/log-table'
import { DetailPage, ErrorAlert } from '@/dashboard/components/page'
import { QueryTable } from '@/dashboard/components/query-table'
import { RequestSummary } from '@/dashboard/components/request-summary'
import { OutgoingRequestTable } from '@/dashboard/components/request-table'
import { Card, CardContent } from '@/dashboard/components/ui/card'
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/dashboard/components/ui/tabs'
import { useDetail } from '@/dashboard/hooks/use-entries'

const RelationTabs = ({
    response,
}: {
    response: IncomingRequestDetailResponse
}) => {
    const logs = response.relation_entries?.logs ?? []
    const queries = response.relation_entries?.queries ?? []
    const exceptions = response.relation_entries?.exceptions ?? []
    const outgoingRequests = response.relation_entries?.outgoing_requests ?? []

    return (
        <Card>
            <CardContent>
                <Tabs defaultValue="logs">
                    <TabsList className="flex-wrap">
                        <TabsTrigger value="logs">
                            Logs ({logs.length})
                        </TabsTrigger>
                        <TabsTrigger value="queries">
                            Queries ({queries.length})
                        </TabsTrigger>
                        <TabsTrigger value="exceptions">
                            Exceptions ({exceptions.length})
                        </TabsTrigger>
                        <TabsTrigger value="outgoingRequests">
                            Outgoing Requests ({outgoingRequests.length})
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="logs">
                        <LogTable entries={logs} />
                    </TabsContent>
                    <TabsContent value="queries">
                        <QueryTable entries={queries} />
                    </TabsContent>
                    <TabsContent value="exceptions">
                        <ExceptionTable entries={exceptions} />
                    </TabsContent>
                    <TabsContent value="outgoingRequests">
                        <OutgoingRequestTable entries={outgoingRequests} />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}

export const IncomingRequestDetail = () => {
    const { id } = useParams<{ id: string }>()
    const {
        data: response,
        error,
        isLoading,
    } = useDetail<IncomingRequestDetailResponse>('incoming-requests', id)

    if (isLoading) {
        return <Loader />
    }

    if (error || !response) {
        return (
            <ErrorAlert description="Failed to load incoming request details" />
        )
    }

    return (
        <DetailPage title="Incoming Request Details">
            <RequestSummary request={response} uriLabel="Path" />
            <JsonCard data={response.headers} title="Headers" />
            <JsonCard data={response.payload} title="Request Body" />
            <JsonCard data={response.response} title="Response" />
            <RelationTabs response={response} />
        </DetailPage>
    )
}
