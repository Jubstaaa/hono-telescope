import {
    DatabaseIcon,
    DownloadIcon,
    FileTextIcon,
    LayoutDashboardIcon,
    OctagonAlertIcon,
    UploadIcon,
} from 'lucide-react'
import { Link, useLocation } from 'react-router'

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/dashboard/components/ui/sidebar'

import TelescopeIcon from '../telescope-icon.svg'

const menuItems = [
    { icon: LayoutDashboardIcon, label: 'Dashboard', path: '/' },
    {
        icon: DownloadIcon,
        label: 'Incoming Requests',
        path: '/incoming-requests',
    },
    {
        icon: UploadIcon,
        label: 'Outgoing Requests',
        path: '/outgoing-requests',
    },
    { icon: DatabaseIcon, label: 'Queries', path: '/queries' },
    { icon: OctagonAlertIcon, label: 'Exceptions', path: '/exceptions' },
    { icon: FileTextIcon, label: 'Logs', path: '/logs' },
]

const isActive = (pathname: string, path: string) =>
    path === '/'
        ? pathname === '/' || pathname === ''
        : pathname === path || pathname.startsWith(`${path}/`)

export function AppSidebar() {
    const { pathname } = useLocation()

    return (
        <Sidebar>
            <SidebarHeader className="h-16 flex-row items-center gap-2 border-b px-4">
                <img alt="" className="size-8" src={TelescopeIcon} />
                <span className="text-lg font-semibold">Hono Telescope</span>
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarMenu>
                        {menuItems.map(item => (
                            <SidebarMenuItem key={item.path}>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isActive(pathname, item.path)}>
                                    <Link to={item.path}>
                                        <item.icon />
                                        <span>{item.label}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}
