import { ReloadOutlined } from '@ant-design/icons'
import { Button, Flex, theme, Typography } from 'antd'

import type { LogResponse } from '@/core/hono/dashboard-api'

import { LogTable } from '@/dashboard/components/log-table'
import { useList } from '@/dashboard/hooks/use-entries'

const { Title } = Typography

export const LogList = () => {
    const { token } = theme.useToken()
    const {
        data: entries,
        isLoading,
        isRefreshing,
        refetch,
    } = useList<LogResponse>('logs')

    return (
        <Flex gap="large" vertical>
            <Flex align="center" justify="space-between">
                <Title level={2} style={{ color: token.colorText, margin: 0 }}>
                    Logs
                </Title>
                <Button
                    icon={<ReloadOutlined />}
                    loading={isRefreshing}
                    onClick={refetch}>
                    Refresh
                </Button>
            </Flex>
            <LogTable entries={entries} loading={isLoading} />
        </Flex>
    )
}
