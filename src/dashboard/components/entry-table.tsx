import {
    type ColumnDef,
    createColumnHelper,
    createPaginatedRowModel,
    rowPaginationFeature,
    tableFeatures,
    useTable,
} from '@tanstack/react-table'
import { Link, useNavigate } from 'react-router'

import { Button } from '@/dashboard/components/ui/button'
import { Spinner } from '@/dashboard/components/ui/spinner'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/dashboard/components/ui/table'

interface Entry {
    id: string
}

const features = tableFeatures({
    paginatedRowModel: createPaginatedRowModel(),
    rowPaginationFeature,
})

type EntryColumns<T extends Entry> = ColumnDef<typeof features, T>[]

export const entryColumns = <T extends Entry>() =>
    createColumnHelper<typeof features, T>()

interface EntryTableProps<T extends Entry> {
    columns: EntryColumns<T>
    dataSource: T[]
    loading?: boolean | undefined
    path: string
}

const PAGE_SIZE = 50

interface EntryPaginationProps {
    canNext: boolean
    canPrevious: boolean
    onNext: () => void
    onPrevious: () => void
    pageCount: number
    pageIndex: number
}

const EntryPagination = ({
    canNext,
    canPrevious,
    onNext,
    onPrevious,
    pageCount,
    pageIndex,
}: EntryPaginationProps) =>
    pageCount > 1 ? (
        <div className="flex items-center justify-end gap-2">
            <span className="text-muted-foreground text-sm">
                Page {pageIndex + 1} of {pageCount}
            </span>
            <Button
                disabled={!canPrevious}
                size="sm"
                variant="outline"
                onClick={onPrevious}>
                Previous
            </Button>
            <Button
                disabled={!canNext}
                size="sm"
                variant="outline"
                onClick={onNext}>
                Next
            </Button>
        </div>
    ) : null

function EntryTable<T extends Entry>({
    columns,
    dataSource,
    loading,
    path,
}: EntryTableProps<T>) {
    const navigate = useNavigate()
    const table = useTable({
        columns,
        data: dataSource,
        features,
        getRowId: row => row.id,
        initialState: { pagination: { pageIndex: 0, pageSize: PAGE_SIZE } },
    })
    const rows = table.getRowModel().rows
    const pageCount = table.getPageCount()

    return (
        <div className="flex flex-col gap-3">
            <div className="rounded-lg border">
                <Table className="min-w-[800px]">
                    <TableHeader className="bg-muted/50">
                        {table.getHeaderGroups().map(group => (
                            <TableRow key={group.id}>
                                {group.headers.map(header => (
                                    <TableHead key={header.id}>
                                        <table.FlexRender header={header} />
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {loading || rows.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    className="text-muted-foreground h-24 text-center"
                                    colSpan={columns.length}>
                                    {loading ? (
                                        <Spinner className="mx-auto size-6" />
                                    ) : (
                                        'No entries yet'
                                    )}
                                </TableCell>
                            </TableRow>
                        ) : (
                            rows.map(row => (
                                <TableRow
                                    key={row.id}
                                    className="cursor-pointer"
                                    onClick={event => {
                                        if (
                                            (
                                                event.target as HTMLElement
                                            ).closest('a')
                                        ) {
                                            return
                                        }

                                        void navigate(`/${path}/${row.id}`)
                                    }}>
                                    {row.getAllCells().map((cell, index) => (
                                        <TableCell
                                            key={cell.id}
                                            className="max-w-md truncate">
                                            {index === 0 ? (
                                                <Link
                                                    className="text-primary underline-offset-4 hover:underline"
                                                    to={`/${path}/${row.id}`}>
                                                    <table.FlexRender
                                                        cell={cell}
                                                    />
                                                </Link>
                                            ) : (
                                                <table.FlexRender cell={cell} />
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            <EntryPagination
                canNext={table.getCanNextPage()}
                canPrevious={table.getCanPreviousPage()}
                pageCount={pageCount}
                pageIndex={table.state.pagination.pageIndex}
                onNext={() => {
                    table.nextPage()
                }}
                onPrevious={() => {
                    table.previousPage()
                }}
            />
        </div>
    )
}

export default EntryTable
