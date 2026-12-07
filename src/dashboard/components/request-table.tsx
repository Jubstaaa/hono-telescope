import type {
    IncomingRequestResponse,
    OutgoingRequestResponse,
} from '@/core/hono/dashboard-api'

import { formatDate } from '../format'
import EntryTable, { entryColumns } from './entry-table'
import { DurationTag, MethodTag, StatusTag } from './tags'

type RequestRow = IncomingRequestResponse | OutgoingRequestResponse

interface RequestTableProps {
    entries: RequestRow[]
    loading?: boolean
}

const column = entryColumns<RequestRow>()

const columns = column.columns([
    column.accessor('method', {
        cell: info => <MethodTag method={info.getValue()} />,
        header: 'Method',
    }),
    column.accessor('uri', { header: 'Path' }),
    column.accessor('response_status', {
        cell: info => <StatusTag status={info.getValue()} />,
        header: 'Status',
    }),
    column.accessor('duration', {
        cell: info => <DurationTag value={info.getValue()} />,
        header: 'Duration',
    }),
    column.accessor('created_at', {
        cell: info => formatDate(info.getValue()),
        header: 'Time',
    }),
])

export const IncomingRequestTable = ({
    entries,
    loading = false,
}: RequestTableProps) => (
    <EntryTable
        columns={columns}
        dataSource={entries}
        loading={loading}
        path="incoming-requests"
    />
)

export const OutgoingRequestTable = ({
    entries,
    loading = false,
}: RequestTableProps) => (
    <EntryTable
        columns={columns}
        dataSource={entries}
        loading={loading}
        path="outgoing-requests"
    />
)
