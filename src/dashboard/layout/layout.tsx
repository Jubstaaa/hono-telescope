import {
    Alert,
    Flex,
    Grid,
    Image,
    Layout,
    Space,
    theme,
    Typography,
} from 'antd'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'

import { Sidebar } from '../components/sidebar'
import { useRefreshAll } from '../hooks/use-entries'
import TelescopeIcon from '../telescope-icon.svg'
import {
    BackButton,
    ClearDataButton,
    GithubButton,
    LiveModeButton,
    ThemeButton,
} from './header-actions'

const { Content, Header, Sider } = Layout
const { Title } = Typography
const { useBreakpoint } = Grid

const useBarStyle = () => {
    const { token } = theme.useToken()

    return {
        backgroundColor: token.colorBgContainer,
        borderBottom: `1px solid ${token.colorBorder}`,
        height: '64px',
    }
}

const SiderBrand = () => {
    const screens = useBreakpoint()
    const { token } = theme.useToken()
    const bar = useBarStyle()

    return (
        <Flex
            align="center"
            gap="8px"
            justify={screens.xs ? 'center' : 'start'}
            style={{ ...bar, padding: '16px' }}>
            <Image
                alt=""
                height={32}
                preview={false}
                src={TelescopeIcon}
                width={32}
            />
            {!screens.xs && (
                <Title level={4} style={{ color: token.colorText, margin: 0 }}>
                    Hono Telescope
                </Title>
            )}
        </Flex>
    )
}

export const MainLayout = () => {
    const screens = useBreakpoint()
    const { token } = theme.useToken()
    const bar = useBarStyle()
    const navigate = useNavigate()
    const location = useLocation()
    const refreshAll = useRefreshAll()
    const [liveMode, setLiveMode] = useState(false)
    const [clearError, setClearError] = useState<null | string>(null)

    const isDashboard = location.pathname === '/' || location.pathname === ''

    useEffect(() => {
        if (!liveMode) return

        const interval = setInterval(refreshAll, 1000)

        return () => {
            clearInterval(interval)
        }
    }, [liveMode, refreshAll])

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                breakpoint="lg"
                collapsed={screens.xs ? true : false}
                collapsible
                style={{ backgroundColor: token.colorBgContainer }}
                trigger={null}
                width={250}>
                <SiderBrand />
                <Sidebar />
            </Sider>

            <Layout>
                <Header
                    style={{
                        ...bar,
                        alignItems: 'center',
                        display: 'flex',
                        gap: '12px',
                        justifyContent: 'space-between',
                        padding: screens.xs ? '0 12px' : '0 24px',
                    }}>
                    <BackButton
                        canGoBack={!isDashboard}
                        onBack={() => {
                            void navigate(-1)
                        }}
                    />
                    <Space size="middle">
                        <ClearDataButton onError={setClearError} />
                        <LiveModeButton
                            liveMode={liveMode}
                            onToggle={() => {
                                setLiveMode(!liveMode)
                            }}
                        />
                        <ThemeButton />
                        <GithubButton />
                    </Space>
                </Header>

                <Content style={{ overflow: 'auto' }}>
                    <div
                        style={{
                            height: '100%',
                            padding: screens.xs ? '12px' : '24px',
                        }}>
                        {clearError && (
                            <Alert
                                closable={{
                                    onClose: () => {
                                        setClearError(null)
                                    },
                                }}
                                showIcon
                                style={{ marginBottom: '16px' }}
                                title={clearError}
                                type="error"
                            />
                        )}
                        <Outlet />
                    </div>
                </Content>
            </Layout>
        </Layout>
    )
}
