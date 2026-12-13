import { useParams } from 'react-router'

import type { ExceptionDetailResponse } from '@/core/hono/dashboard-api'

import { JsonCard } from '@/dashboard/components/json-viewer'
import Loader from '@/dashboard/components/loader'
import {
    CodeText,
    DescriptionItem,
    DescriptionList,
    DetailPage,
    ErrorAlert,
    ParentLink,
    TitledCard,
} from '@/dashboard/components/page'
import { ExceptionTag } from '@/dashboard/components/tags'
import { formatDate } from '@/dashboard/format'
import { useDetail } from '@/dashboard/hooks/use-entries'

export const ExceptionDetail = () => {
    const { id } = useParams<{ id: string }>()
    const {
        data: entry,
        error,
        isLoading,
    } = useDetail<ExceptionDetailResponse>('exceptions', id)

    if (isLoading) {
        return <Loader />
    }

    if (error || !entry) {
        return <ErrorAlert description="Failed to load exception details" />
    }

    return (
        <DetailPage title="Exception Details">
            <DescriptionList>
                <DescriptionItem label="Exception">
                    <ExceptionTag classNum={entry.class} />
                </DescriptionItem>
                <DescriptionItem label="Time">
                    {formatDate(entry.created_at)}
                </DescriptionItem>
                {entry.parent_id ? (
                    <DescriptionItem label="Request" wide>
                        <ParentLink id={entry.parent_id}>
                            Open the request that produced this exception
                        </ParentLink>
                    </DescriptionItem>
                ) : null}
            </DescriptionList>

            <TitledCard title="Message">{entry.message}</TitledCard>

            {entry.trace && entry.trace.length > 0 ? (
                <TitledCard title="Stack Trace">
                    <CodeText>{entry.trace}</CodeText>
                </TitledCard>
            ) : null}

            <JsonCard data={entry.context} title="Context" />
        </DetailPage>
    )
}
