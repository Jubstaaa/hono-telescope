import {
    Alert,
    Card,
    Descriptions,
    Flex,
    Grid,
    Tabs,
    theme,
    Typography,
} from 'antd'
import { useParams } from 'react-router'

import type { IncomingRequestDetailResponse } from '@/core/hono/dashboard-api'

import { ExceptionTable } from '../../components/exception-table'
import { JsonViewer } from '../../components/json-viewer'
import Loader from '../../components/loader'
import { LogTable } from '../../components/log-table'
import { OutgoingRequestTable } from '../../components/outgoing-request-table'
import { QueryTable } from '../../components/query-table'
import { DurationTag, MethodTag, StatusTag } from '../../components/tags'
import { formatDate } from '../../format'
import { useDetail } from '../../hooks/use-entries'

const { Text, Title } = Typography
const { useBreakpoint } = Grid

const RequestSummary = ({
    response,
}: {
    response: IncomingRequestDetailResponse
}) => {
    const { token } = theme.useToken()
    const screens = useBreakpoint()

    return (
        <Card style={{ backgroundColor: token.colorBgContainer }}>
            <Descriptions bordered={!screens.xs} column={screens.md ? 2 : 1}>
                <Descriptions.Item label="Method" span={1}>
                    <MethodTag method={response.method} />
                </Descriptions.Item>
                <Descriptions.Item label="Status" span={1}>
                    <StatusTag status={response.response_status} />
                </Descriptions.Item>
                <Descriptions.Item label="Path" span={2}>
                    <Text code style={{ color: token.colorText }}>
                        {response.uri || '/'}
                    </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Duration" span={1}>
                    <DurationTag value={response.duration} />
                </Descriptions.Item>
                <Descriptions.Item label="Time" span={1}>
                    {formatDate(response.created_at || '')}
                </Descriptions.Item>
            </Descriptions>
        </Card>
    )
}

const JsonCard = ({
    data,
    title,
}: {
    data: Record<string, unknown>
    title: string
}) => {
    const { token } = theme.useToken()

    if (Object.keys(data).length === 0) return null

    return (
        <Card
            size="small"
            style={{ backgroundColor: token.colorBgContainer }}
            title={title}>
            <JsonViewer data={data} />
        </Card>
    )
}

const RelationTabs = ({
    response,
}: {
    response: IncomingRequestDetailResponse
}) => {
    const { token } = theme.useToken()
    const logs = response.relation_entries?.logs ?? []
    const queries = response.relation_entries?.queries ?? []
    const exceptions = response.relation_entries?.exceptions ?? []
    const outgoingRequests = response.relation_entries?.outgoing_requests ?? []

    return (
        <Card style={{ backgroundColor: token.colorBgContainer }}>
            <Tabs
                items={[
                    {
                        children: <LogTable entries={logs} />,
                        key: 'logs',
                        label: `Logs (${logs.length})`,
                    },
                    {
                        children: <QueryTable entries={queries} />,
                        key: 'queries',
                        label: `Queries (${queries.length})`,
                    },
                    {
                        children: <ExceptionTable entries={exceptions} />,
                        key: 'exceptions',
                        label: `Exceptions (${exceptions.length})`,
                    },
                    {
                        children: (
                            <OutgoingRequestTable entries={outgoingRequests} />
                        ),
                        key: 'outgoingRequests',
                        label: `Outgoing Requests (${outgoingRequests.length})`,
                    },
                ]}
            />
        </Card>
    )
}

export const IncomingRequestDetail = () => {
    const { id } = useParams<{ id: string }>()
    const { token } = theme.useToken()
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
            <Alert
                description="Failed to load incoming request details"
                showIcon
                title="Error"
                type="error"
            />
        )
    }

    return (
        <>
            <Title level={2} style={{ color: token.colorText }}>
                Incoming Request Details
            </Title>

            <Flex gap="large" vertical>
                <RequestSummary response={response} />
                <JsonCard data={response.headers} title="Headers" />
                <JsonCard data={response.payload} title="Request Body" />
                <JsonCard data={response.response} title="Response" />
                <RelationTabs response={response} />
            </Flex>
        </>
    )
}
