import { formatDate } from '../format'
import { DescriptionItem, DescriptionList } from './page'
import { DurationTag, MethodTag, StatusTag } from './tags'

export function RequestSummary({
    request,
    uriLabel,
}: {
    request: {
        created_at: string
        duration: number
        method: string
        response_status: number
        uri: string
    }
    uriLabel: string
}) {
    return (
        <DescriptionList>
            <DescriptionItem label="Method">
                <MethodTag method={request.method} />
            </DescriptionItem>
            <DescriptionItem label="Status">
                <StatusTag status={request.response_status} />
            </DescriptionItem>
            <DescriptionItem label={uriLabel} wide>
                <code className="bg-muted rounded px-1.5 py-0.5 font-mono">
                    {request.uri || '/'}
                </code>
            </DescriptionItem>
            <DescriptionItem label="Duration">
                <DurationTag value={request.duration} />
            </DescriptionItem>
            <DescriptionItem label="Time">
                {formatDate(request.created_at)}
            </DescriptionItem>
        </DescriptionList>
    )
}
