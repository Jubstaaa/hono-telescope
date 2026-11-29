import {
    Alert,
    Card,
    Descriptions,
    Flex,
    Grid,
    Tag,
    theme,
    Typography,
} from 'antd'
import { Link, useParams } from 'react-router'

import type { QueryDetailResponse } from '@/core/hono/dashboard-api'

import Loader from '@/dashboard/components/loader'
import { DurationTag } from '@/dashboard/components/tags'
import { formatDate } from '@/dashboard/format'
import { useDetail } from '@/dashboard/hooks/use-entries'

const { Text, Title } = Typography
const { useBreakpoint } = Grid

const QueryOverview = ({ query }: { query: QueryDetailResponse }) => {
    const { token } = theme.useToken()
    const screens = useBreakpoint()
    const descriptionsColumn = screens.md ? 2 : 1

    return (
        <Card style={{ backgroundColor: token.colorBgContainer }}>
            <Descriptions bordered={!screens.xs} column={descriptionsColumn}>
                <Descriptions.Item label="Connection" span={1}>
                    <Tag color="blue">{query.connection || 'default'}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Duration" span={1}>
                    <DurationTag slowAt={200} value={query.time} warnAt={50} />
                </Descriptions.Item>
                <Descriptions.Item label="Status" span={1}>
                    {query.failed ? (
                        <Tag color="red">failed</Tag>
                    ) : (
                        <Tag color="green">ok</Tag>
                    )}
                </Descriptions.Item>
                <Descriptions.Item label="Time" span={1}>
                    {formatDate(query.created_at)}
                </Descriptions.Item>
                {query.parent_id && (
                    <Descriptions.Item
                        label="Request"
                        span={descriptionsColumn}>
                        <Link to={`/incoming-requests/${query.parent_id}`}>
                            Open the request this query ran in
                        </Link>
                    </Descriptions.Item>
                )}
            </Descriptions>
        </Card>
    )
}

const QueryText = ({ sql }: { sql: string }) => {
    const { token } = theme.useToken()

    return (
        <Card
            size="small"
            style={{ backgroundColor: token.colorBgContainer }}
            title="Query">
            <Text
                style={{
                    display: 'block',
                    fontFamily: 'monospace',
                    fontSize: 13,
                    whiteSpace: 'pre-wrap',
                }}>
                {sql}
            </Text>
        </Card>
    )
}

const QueryBindings = ({ bindings }: { bindings: string[] }) => {
    const { token } = theme.useToken()
    const screens = useBreakpoint()

    return (
        <Card
            size="small"
            style={{ backgroundColor: token.colorBgContainer }}
            title="Bindings">
            <Descriptions bordered={!screens.xs} column={1} size="small">
                {bindings.map((binding, index) => (
                    <Descriptions.Item
                        key={index}
                        label={`Binding ${index + 1}`}>
                        <Text code>{binding}</Text>
                    </Descriptions.Item>
                ))}
            </Descriptions>
        </Card>
    )
}

export const QueryDetail = () => {
    const { id } = useParams<{ id: string }>()
    const { token } = theme.useToken()
    const {
        data: query,
        error,
        isLoading,
    } = useDetail<QueryDetailResponse>('queries', id)

    if (isLoading) {
        return <Loader />
    }

    if (error || !query) {
        return (
            <Alert
                description="Failed to load query details"
                showIcon
                title="Error"
                type="error"
            />
        )
    }

    return (
        <>
            <Title level={2} style={{ color: token.colorText }}>
                Query Details
            </Title>

            <Flex gap="large" vertical>
                <QueryOverview query={query} />

                {query.failed && (
                    <Alert
                        description={
                            query.error ??
                            'The database client reported no message.'
                        }
                        showIcon
                        title="This query failed"
                        type="error"
                    />
                )}

                {query.query && <QueryText sql={query.query} />}

                {query.bindings.length > 0 && (
                    <QueryBindings bindings={query.bindings} />
                )}
            </Flex>
        </>
    )
}
