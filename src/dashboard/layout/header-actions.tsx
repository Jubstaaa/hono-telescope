import type { ReactElement } from 'react'

import { SiGithub } from '@icons-pack/react-simple-icons'
import { cn } from 'cn'
import {
    ArrowLeftIcon,
    MoonIcon,
    RadarIcon,
    SunIcon,
    Trash2Icon,
} from 'lucide-react'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/dashboard/components/ui/alert-dialog'
import { Button } from '@/dashboard/components/ui/button'
import { Spinner } from '@/dashboard/components/ui/spinner'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/dashboard/components/ui/tooltip'

import { useClearData } from '../hooks/use-entries'
import { useTheme } from '../theme-context'

export function BackButton({
    canGoBack,
    onBack,
}: {
    canGoBack: boolean
    onBack: () => void
}) {
    return (
        <WithTooltip label="Back">
            <Button
                aria-label="Back"
                disabled={!canGoBack}
                onClick={onBack}
                size="icon"
                variant="outline">
                <ArrowLeftIcon />
            </Button>
        </WithTooltip>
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
        <AlertDialog>
            <WithTooltip label="Clear all data">
                <AlertDialogTrigger asChild>
                    <Button
                        aria-label="Clear all data"
                        className="text-destructive"
                        disabled={isLoading}
                        size="icon"
                        variant="outline">
                        {isLoading ? <Spinner /> : <Trash2Icon />}
                    </Button>
                </AlertDialogTrigger>
            </WithTooltip>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Clear all data?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Every recorded request, query, log and exception is
                        deleted. This cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={() => {
                            void handleClear()
                        }}
                        variant="destructive">
                        Clear everything
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export function GithubButton() {
    return (
        <WithTooltip label="View the project on GitHub">
            <Button asChild size="icon" variant="outline">
                <a
                    aria-label="View the project on GitHub"
                    href="https://github.com/Jubstaaa/hono-telescope"
                    rel="noreferrer"
                    target="_blank">
                    <SiGithub />
                </a>
            </Button>
        </WithTooltip>
    )
}

export function LiveModeButton({
    liveMode,
    onToggle,
}: {
    liveMode: boolean
    onToggle: () => void
}) {
    return (
        <WithTooltip
            label={
                liveMode
                    ? 'Live mode is on — refreshing every second'
                    : 'Turn on live mode'
            }>
            <Button
                aria-label={
                    liveMode ? 'Turn off live mode' : 'Turn on live mode'
                }
                aria-pressed={liveMode}
                onClick={onToggle}
                size="icon"
                variant="outline">
                <RadarIcon
                    className={cn(
                        liveMode &&
                            'animate-live-pulse text-blue-600 dark:text-blue-400'
                    )}
                />
            </Button>
        </WithTooltip>
    )
}

export function ThemeButton() {
    const { isDark, toggleTheme } = useTheme()
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode'

    return (
        <WithTooltip label={label}>
            <Button
                aria-label={label}
                onClick={toggleTheme}
                size="icon"
                variant="outline">
                {isDark ? <SunIcon /> : <MoonIcon />}
            </Button>
        </WithTooltip>
    )
}

function WithTooltip({
    children,
    label,
}: {
    children: ReactElement
    label: string
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    )
}
