import { useParams } from 'react-router'

import type { OutgoingRequestDetailResponse } from '@/core/hono/dashboard-api'

import { JsonCard } from '@/dashboard/components/json-viewer'
import Loader from '@/dashboard/components/loader'
import { DetailPage, ErrorAlert } from '@/dashboard/components/page'
import { RequestSummary } from '@/dashboard/components/request-summary'
import { useDetail } from '@/dashboard/hooks/use-entries'

export const OutgoingRequestDetail = () => {
    const { id } = useParams<{ id: string }>()
    const {
        data: request,
        error,
        isLoading,
    } = useDetail<OutgoingRequestDetailResponse>('outgoing-requests', id)

    if (isLoading) {
        return <Loader />
    }

    if (error || !request) {
        return (
            <ErrorAlert description="Failed to load outgoing request details" />
        )
    }

    return (
        <DetailPage title="Outgoing Request Details">
            <RequestSummary request={request} uriLabel="URL" />
            <JsonCard data={request.headers} title="Headers" />
            <JsonCard data={request.payload} title="Request Body" />
            <JsonCard data={request.response} title="Response" />
        </DetailPage>
    )
}
