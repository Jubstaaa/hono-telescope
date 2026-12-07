import { Spinner } from '@/dashboard/components/ui/spinner'

function Loader() {
    return (
        <div className="flex h-full items-center justify-center py-16">
            <Spinner className="size-8" />
        </div>
    )
}

export default Loader
