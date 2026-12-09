import {h} from 'vue'
import {DeleteOutlined, EditOutlined, FileAddOutlined, FileSearchOutlined,} from '@antdv-next/icons'
import type {BasicIdMetadata} from '@loncra/client/commons'
import type {CrudLocale} from '../../locale'
import {withCount} from '../format'
import {
    type AuthorityProps,
    BUILTIN_ACTION_ID,
    type RecordActionDefinition,
    type ToolbarActionContext,
    type ToolbarActionDefinition,
} from './actions'
import {isDeletableService} from './useCrudDelete'

export interface DefaultToolbarActionsOptions<TEntity extends BasicIdMetadata<unknown>> {
    authority?: AuthorityProps
    locale: CrudLocale
    /** 附加到操作图标上的 class，如表格标题区用 `align` */
    iconClass?: string
    onAdd: (ctx: ToolbarActionContext<TEntity>) => void
}

/** 默认工具栏动作（**集合**级：不针对某条记录）：`add` */
export function createDefaultToolbarActions<TEntity extends BasicIdMetadata<unknown>>(
    options: DefaultToolbarActionsOptions<TEntity>,
): ToolbarActionDefinition<TEntity>[] {
    const iconClass = options.iconClass
    return [
        {
            id: 'add',
            permission: options.authority?.add,
            label: () => options.locale.add,
            icon: () => h(FileAddOutlined, {class: iconClass}),
            run: (ctx) => options.onAdd(ctx),
        },
    ]
}

export interface DefaultBulkActionsOptions<TEntity extends BasicIdMetadata<unknown>> {
    authority?: AuthorityProps
    service: unknown
    locale: CrudLocale
    remove: (records: TEntity[]) => void
}

/** 默认批量动作（**选中集合**级）：`deleteSelected` */
export function createDefaultBulkActions<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TId,
>(options: DefaultBulkActionsOptions<TEntity>): ToolbarActionDefinition<TEntity>[] {
    return [
        {
            id: BUILTIN_ACTION_ID.DELETE_SELECTED,
            permission: options.authority?.delete,
            danger: true,
            enabled: (ctx) =>
                ctx.selectedItems.length > 0 && isDeletableService<TBody, TEntity, TId>(options.service),
            label: (ctx) => withCount(options.locale.deleteSelected, ctx.selectedItems.length),
            icon: () => h(DeleteOutlined),
            run: (ctx) => options.remove(ctx.selectedItems),
        },
    ]
}

export interface DefaultRecordActionsOptions<TEntity extends BasicIdMetadata<unknown>> {
    authority?: AuthorityProps
    service: unknown
    locale: CrudLocale
    remove: (records: TEntity[]) => void
    onEdit: (record: TEntity) => void
    onDetail: (record: TEntity) => void
}

/** 默认行内动作（**单条记录**级）：`edit` / `detail` / `delete` —— 对齐它喂的 `recordActions` */
export function createDefaultRecordActions<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TId,
>(options: DefaultRecordActionsOptions<TEntity>): RecordActionDefinition<TEntity>[] {
    return [
        {
            id: BUILTIN_ACTION_ID.EDIT,
            permission: options.authority?.edit,
            label: () => options.locale.edit,
            icon: () => h(EditOutlined),
            run: (ctx) => {
                if (ctx.record) {
                    options.onEdit(ctx.record)
                }
            },
        },
        {
            id: BUILTIN_ACTION_ID.DETAIL,
            permission: options.authority?.detail,
            label: () => options.locale.detail,
            icon: () => h(FileSearchOutlined),
            run: (ctx) => {
                if (ctx.record) {
                    options.onDetail(ctx.record)
                }
            },
        },
        {
            id: BUILTIN_ACTION_ID.DELETE,
            permission: options.authority?.delete,
            danger: true,
            enabled: () => isDeletableService<TBody, TEntity, TId>(options.service),
            label: () => options.locale.deleteText,
            icon: () => h(DeleteOutlined),
            run: (ctx) => {
                if (ctx.record) {
                    options.remove([ctx.record])
                }
            },
        },
    ]
}
