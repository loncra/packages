import type {CSSProperties} from 'vue'
import type {FormItemProps, InputProps, SelectProps, TableProps} from 'antdv-next'
import type {IdValueMetadata} from "@loncra/client";

export interface KeyValueRow extends IdValueMetadata<string, string[] | string | undefined>{
    key: string
}

export interface FieldProp {
    rules?:FormItemProps['rules']
    props?:Record<string, unknown>
    readonly?:boolean
}

export interface KeyValueRowProp extends KeyValueRow {
    keyProp?:FieldProp
    valueProp?:FieldProp
    origin?: KeyValueRow
    editing?:boolean
    hiddeAction?:boolean
    columnConfig?:FieldProp
}

export interface KeyValueColumnConfig {
    title?: string
    field?: string
    config?:FieldProp
}

export interface KeyValueTableClasses {
    root?: string
    table?: TableProps['classes']
    title?: string
    keyInput?: InputProps['classes']
    valueInput?: InputProps['classes']
    valueSelect?: SelectProps['classes']
    action?: string
}

export interface KeyValueTableStyles {
    root?: CSSProperties
    table?: TableProps['styles']
    title?: CSSProperties
    keyInput?: InputProps['styles']
    valueInput?: InputProps['styles']
    valueSelect?: SelectProps['styles']
    action?: CSSProperties
}

export interface KeyValueTableProps {
    value?: KeyValueRow[]
    formItemNamePrefix?: string[]
    title?: string
    multipleValue?: boolean
    addable?: boolean
    columns?: {
        key?: KeyValueColumnConfig
        value?: KeyValueColumnConfig
    }
    prefixCls?: string
    class?: unknown
    rootClass?: string
    style?: unknown
    classes?: KeyValueTableClasses
    styles?: KeyValueTableStyles
}

export interface KeyValueTableEmits {
    'update:value': (value: KeyValueRow[]) => void
    change: (item: KeyValueRow, data: KeyValueRow[]) => void
}

export interface KeyValueTableSlots {
    title?: (ctx: { title?: string }) => unknown
}

export interface KeyValueTableExpose {
    confirmAllEditingRows: () => void
}
