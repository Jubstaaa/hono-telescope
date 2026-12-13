import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'

import { DASHBOARD_READ_ONLY } from '../base-path'
import { AppSidebar } from '../components/app-sidebar'
import { ErrorAlert } from '../components/page'
import { Button } from '../components/ui/button'
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from '../components/ui/sidebar'
import { TooltipProvider } from '../components/ui/tooltip'
import { useRefreshAll } from '../hooks/use-entries'
import {
    BackButton,
    ClearDataButton,
    GithubButton,
    LiveModeButton,
    ThemeButton,
} from './header-actions'

export const MainLayout = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const refreshAll = useRefreshAll()
    const [liveMode, setLiveMode] = useState(false)
    const [clearError, setClearError] = useState<null | string>(null)

    const isDashboard = location.pathname === '/' || location.pathname === ''

    useEffect(() => {
        if (!liveMode) {
            return
        }

        const interval = setInterval(refreshAll, 1000)

        return () => {
            clearInterval(interval)
        }
    }, [liveMode, refreshAll])

    return (
        <TooltipProvider>
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <header className="bg-background sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-6">
                        <div className="flex items-center gap-2">
                            <SidebarTrigger className="md:hidden" />
                            <BackButton
                                canGoBack={!isDashboard}
                                onBack={() => {
                                    void navigate(-1)
                                }}
                            />
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3">
                            {DASHBOARD_READ_ONLY() ? null : (
                                <ClearDataButton onError={setClearError} />
                            )}
                            <LiveModeButton
                                liveMode={liveMode}
                                onToggle={() => {
                                    setLiveMode(!liveMode)
                                }}
                            />
                            <ThemeButton />
                            <GithubButton />
                        </div>
                    </header>

                    <div className="flex flex-1 flex-col gap-4 p-3 sm:p-6">
                        {clearError ? (
                            <ErrorAlert
                                action={
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => {
                                            setClearError(null)
                                        }}>
                                        Dismiss
                                    </Button>
                                }
                                description={clearError}
                            />
                        ) : null}
                        <Outlet />
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    )
}
