import { useParams } from 'react-router'

import type { LogDetailResponse } from '@/core/hono/dashboard-api'

import { JsonCard } from '@/dashboard/components/json-viewer'
import Loader from '@/dashboard/components/loader'
import {
    DescriptionItem,
    DescriptionList,
    DetailPage,
    ErrorAlert,
    TitledCard,
} from '@/dashboard/components/page'
import { LevelTag } from '@/dashboard/components/tags'
import { formatDate } from '@/dashboard/format'
import { useDetail } from '@/dashboard/hooks/use-entries'

export const LogDetail = () => {
    const { id } = useParams<{ id: string }>()
    const {
        data: entry,
        error,
        isLoading,
    } = useDetail<LogDetailResponse>('logs', id)

    if (isLoading) {
        return <Loader />
    }

    if (error || !entry) {
        return <ErrorAlert description="Failed to load log details" />
    }

    return (
        <DetailPage title="Log Details">
            <DescriptionList>
                <DescriptionItem label="Level">
                    <LevelTag level={entry.level} />
                </DescriptionItem>
                <DescriptionItem label="Time">
                    {formatDate(entry.created_at)}
                </DescriptionItem>
            </DescriptionList>
            <TitledCard title="Message">{entry.message}</TitledCard>
            <JsonCard data={entry.context} title="Context" />
        </DetailPage>
    )
}
