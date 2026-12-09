import type {KeyValueRow} from './types'

export function readRowField(record: KeyValueRow, field: string): string | string[] | undefined {
    return (record as unknown as Record<string, string | string[]>)[field]
}

export function writeRowField(record: KeyValueRow, field: string, value: string | string[] | undefined): void {
    (record as unknown as Record<string, string | string[] | undefined>)[field] = value
}
