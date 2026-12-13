import JsonView from '@uiw/react-json-view'

import { useTheme } from '../theme-context'
import { TitledCard } from './page'

const baseTheme = {
    '--w-rjv-arrow-color': 'var(--muted-foreground)',
    '--w-rjv-background-color': 'transparent',
    '--w-rjv-brackets-color': 'var(--muted-foreground)',
    '--w-rjv-colon-color': 'var(--muted-foreground)',
    '--w-rjv-copied-color': 'var(--foreground)',
    '--w-rjv-copied-success-color': 'var(--color-green-600)',
    '--w-rjv-curlybraces-color': 'var(--muted-foreground)',
    '--w-rjv-font-family': 'var(--font-mono)',
    '--w-rjv-info-color': 'var(--muted-foreground)',
    '--w-rjv-key-number': 'var(--foreground)',
    '--w-rjv-key-string': 'var(--foreground)',
    '--w-rjv-line-color': 'var(--border)',
    '--w-rjv-type-boolean-color': 'var(--color-amber-600)',
    '--w-rjv-type-null-color': 'var(--destructive)',
}

export function JsonCard({
    data,
    title,
}: {
    data: null | Record<string, unknown> | undefined
    title: string
}) {
    if (!data || Object.keys(data).length === 0) {
        return null
    }

    return (
        <TitledCard title={title}>
            <JsonViewer data={data} />
        </TitledCard>
    )
}

function JsonViewer({ data }: { data: Record<string, unknown> }) {
    const { isDark } = useTheme()
    const style = {
        ...baseTheme,
        '--w-rjv-type-number-color': isDark
            ? 'var(--color-blue-400)'
            : 'var(--color-blue-600)',
        '--w-rjv-type-string-color': isDark
            ? 'var(--color-green-400)'
            : 'var(--color-green-700)',
    } as React.CSSProperties

    return (
        <JsonView
            className="text-sm"
            collapsed={false}
            displayDataTypes={false}
            displayObjectSize={false}
            enableClipboard
            style={style}
            value={data}>
            <JsonView.String
                render={({ ...props }, { value }) => (
                    <span {...props}>{String(value)}</span>
                )}
            />
        </JsonView>
    )
}
