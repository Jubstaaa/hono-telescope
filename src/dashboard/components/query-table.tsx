import type { QueryResponse } from '@/core/hono/dashboard-api'

import { formatDate, TAG_COLORS } from '../format'
import EntryTable, { entryColumns } from './entry-table'
import { ColorTag, DurationTag } from './tags'

interface QueryTableProps {
    entries: QueryResponse[]
    loading?: boolean
}

const column = entryColumns<QueryResponse>()

const columns = column.columns([
    column.accessor('query', { header: 'Query' }),
    column.accessor('failed', {
        cell: info =>
            info.getValue() ? (
                <ColorTag color={TAG_COLORS.error}>failed</ColorTag>
            ) : null,
        header: 'Status',
    }),
    column.accessor('time', {
        cell: info => <DurationTag value={info.getValue()} />,
        header: 'Duration',
    }),
    column.accessor('created_at', {
        cell: info => formatDate(info.getValue()),
        header: 'Time',
    }),
])

export const QueryTable = ({ entries, loading }: QueryTableProps) => (
    <EntryTable
        columns={columns}
        dataSource={entries}
        loading={loading}
        path="queries"
    />
)
