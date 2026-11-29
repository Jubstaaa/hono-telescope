import {
    ArrowLeftOutlined,
    DeleteOutlined,
    GithubOutlined,
    MoonOutlined,
    RadarChartOutlined,
    SunOutlined,
} from '@ant-design/icons'
import { Button, Popconfirm, Space, theme, Tooltip } from 'antd'

import { useClearData } from '../hooks/use-entries'
import { useTheme } from '../theme-context'

const ICON_SIZE = { fontSize: '16px' }

export function BackButton({
    canGoBack,
    onBack,
}: {
    canGoBack: boolean
    onBack: () => void
}) {
    const { token } = theme.useToken()

    return (
        <Space size="small">
            <Tooltip title="Back">
                <Button
                    aria-label="Back"
                    disabled={!canGoBack}
                    icon={<ArrowLeftOutlined />}
                    onClick={onBack}
                    style={{ color: token.colorText }}
                />
            </Tooltip>
        </Space>
    )
}

export function ClearDataButton({
    onError,
}: {
    onError: (message: null | string) => void
}) {
    const { clearData, isLoading } = useClearData()

    const handleClear = async () => {
        onError(null)

        try {
            await clearData()
        } catch {
            onError('Failed to clear data')
        }
    }

    return (
        <Popconfirm
            cancelText="Cancel"
            description="Every recorded request, query, log and exception is deleted. This cannot be undone."
            okButtonProps={{ danger: true }}
            okText="Clear everything"
            onConfirm={() => {
                void handleClear()
            }}
            title="Clear all data?">
            <Tooltip title="Clear all data">
                <Button
                    aria-label="Clear all data"
                    danger
                    disabled={isLoading}
                    icon={<DeleteOutlined style={ICON_SIZE} />}
                    loading={isLoading}
                />
            </Tooltip>
        </Popconfirm>
    )
}

export function GithubButton() {
    return (
        <Tooltip title="View the project on GitHub">
            <Button
                aria-label="View the project on GitHub"
                href="https://github.com/Jubstaaa/hono-telescope"
                icon={<GithubOutlined style={ICON_SIZE} />}
                target="_blank"
            />
        </Tooltip>
    )
}

export function LiveModeButton({
    liveMode,
    onToggle,
}: {
    liveMode: boolean
    onToggle: () => void
}) {
    const { token } = theme.useToken()
    const color = liveMode ? token.colorPrimary : token.colorText
    const label = liveMode ? 'Turn off live mode' : 'Turn on live mode'

    return (
        <Tooltip
            title={
                liveMode
                    ? 'Live mode is on — refreshing every second'
                    : 'Turn on live mode'
            }>
            <Button
                aria-label={label}
                icon={
                    <RadarChartOutlined
                        className={liveMode ? 'live-mode-pulse' : ''}
                        style={
                            {
                                '--live-color': color,
                                'color': color,
                                'fontSize': '16px',
                            } as React.CSSProperties & {
                                '--live-color': string
                            }
                        }
                    />
                }
                onClick={onToggle}
            />
        </Tooltip>
    )
}

export function ThemeButton() {
    const { isDark, toggleTheme } = useTheme()
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode'

    return (
        <Tooltip title={label}>
            <Button
                aria-label={label}
                icon={
                    isDark ? (
                        <SunOutlined style={ICON_SIZE} />
                    ) : (
                        <MoonOutlined style={ICON_SIZE} />
                    )
                }
                onClick={toggleTheme}
            />
        </Tooltip>
    )
}
