import type { LogResponse } from '@/core/hono/dashboard-api'

import { formatDate } from '../format'
import EntryTable, { entryColumns } from './entry-table'
import { LevelTag } from './tags'

interface LogTableProps {
    entries: LogResponse[]
    loading?: boolean
}

const column = entryColumns<LogResponse>()

const columns = column.columns([
    column.accessor('level', {
        cell: info => <LevelTag level={info.getValue()} />,
        header: 'Level',
    }),
    column.accessor('message', { header: 'Message' }),
    column.accessor('created_at', {
        cell: info => formatDate(info.getValue()),
        header: 'Time',
    }),
])

export const LogTable = ({ entries, loading }: LogTableProps) => (
    <EntryTable
        columns={columns}
        dataSource={entries}
        loading={loading}
        path="logs"
    />
)
