import type { ExceptionResponse } from '@/core/hono/dashboard-api'

import { formatDate } from '../format'
import EntryTable, { entryColumns } from './entry-table'
import { ExceptionTag } from './tags'

interface ExceptionTableProps {
    entries: ExceptionResponse[]
    loading?: boolean
}

const column = entryColumns<ExceptionResponse>()

const columns = column.columns([
    column.accessor('class', {
        cell: info => <ExceptionTag classNum={info.getValue()} />,
        header: 'Exception',
    }),
    column.accessor('message', { header: 'Message' }),
    column.accessor('created_at', {
        cell: info => formatDate(info.getValue()),
        header: 'Time',
    }),
])

export const ExceptionTable = ({ entries, loading }: ExceptionTableProps) => (
    <EntryTable
        columns={columns}
        dataSource={entries}
        loading={loading}
        path="exceptions"
    />
)
