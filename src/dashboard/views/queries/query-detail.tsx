import { useParams } from 'react-router'

import type { QueryDetailResponse } from '@/core/hono/dashboard-api'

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
import { ColorTag, DurationTag } from '@/dashboard/components/tags'
import { formatDate, TAG_COLORS } from '@/dashboard/format'
import { useDetail } from '@/dashboard/hooks/use-entries'

const QueryOverview = ({ query }: { query: QueryDetailResponse }) => (
    <DescriptionList>
        <DescriptionItem label="Connection">
            <ColorTag color={TAG_COLORS.blue}>
                {query.connection || 'default'}
            </ColorTag>
        </DescriptionItem>
        <DescriptionItem label="Duration">
            <DurationTag slowAt={200} value={query.time} warnAt={50} />
        </DescriptionItem>
        <DescriptionItem label="Status">
            {query.failed ? (
                <ColorTag color={TAG_COLORS.error}>failed</ColorTag>
            ) : (
                <ColorTag color={TAG_COLORS.success}>ok</ColorTag>
            )}
        </DescriptionItem>
        <DescriptionItem label="Time">
            {formatDate(query.created_at)}
        </DescriptionItem>
        {query.parent_id ? (
            <DescriptionItem label="Request" wide>
                <ParentLink id={query.parent_id}>
                    Open the request this query ran in
                </ParentLink>
            </DescriptionItem>
        ) : null}
    </DescriptionList>
)

export const QueryDetail = () => {
    const { id } = useParams<{ id: string }>()
    const {
        data: query,
        error,
        isLoading,
    } = useDetail<QueryDetailResponse>('queries', id)

    if (isLoading) {
        return <Loader />
    }

    if (error || !query) {
        return <ErrorAlert description="Failed to load query details" />
    }

    return (
        <DetailPage title="Query Details">
            <QueryOverview query={query} />

            {query.failed ? (
                <ErrorAlert
                    description={
                        query.error ??
                        'The database client reported no message.'
                    }
                    title="This query failed"
                />
            ) : null}

            {query.query ? (
                <TitledCard title="Query">
                    <CodeText>{query.query}</CodeText>
                </TitledCard>
            ) : null}

            {query.bindings.length > 0 ? (
                <TitledCard title="Bindings">
                    <DescriptionList>
                        {query.bindings.map((binding, index) => (
                            <DescriptionItem
                                key={index}
                                label={`Binding ${index + 1}`}
                                wide>
                                <code className="font-mono">{binding}</code>
                            </DescriptionItem>
                        ))}
                    </DescriptionList>
                </TitledCard>
            ) : null}
        </DetailPage>
    )
}
