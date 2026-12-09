import type {Ref} from 'vue'
import {
    type BasicCrudService,
    type BasicIdMetadata,
    type FilterRequest,
    type FindSearchService,
    type PageRequest,
    type PageResult,
    type PageSearchService,
    type RestResult,
    type ScrollPageResult,
    SYSTEM_CONSTANT,
    type TotalPage,
} from '@loncra/client/commons'

export interface CollectionPageState {
    current?: number
    pageSize?: number
    total?: number
}

export type CollectionPagination = false | CollectionPageState

/** 未指定业务实体时的回退：只保证有 id，对标 commons `BasicIdMetadata` */
export type DefaultCrudEntity = BasicIdMetadata<string | number>

/** 统一默认分页：表格 / 卡片 / 基类三处 `pagination` 的默认值（单页隐藏 + 居中） */
export const DEFAULT_COLLECTION_PAGINATION = {hideOnSinglePage: true, align: 'center'} as const

/** 改查询条件：把 patch 并进持有查询状态的 ref（表格 / 基类共用同一个动作） */
export function patchQuery(
    query: Ref<FilterRequest | PageRequest>,
    patch: FilterRequest,
): FilterRequest | PageRequest {
    const next = {...query.value, ...patch}
    query.value = next
    return next
}

export type CollectionService<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TPage extends ScrollPageResult<TEntity>,
    TId = TEntity[typeof SYSTEM_CONSTANT.ID_NAME],
> =
    | FindSearchService<TEntity, TId>
    | PageSearchService<TEntity, TPage, TId>
    | BasicCrudService<TBody, TEntity, TId>

export function syncPaginationFromPageResult<TEntity>(
    pagination: CollectionPageState,
    pageData: ScrollPageResult<TEntity> & Partial<PageResult<TEntity>> & Partial<TotalPage<TEntity>>,
    fallbackNumber: number,
    rowCount: number,
): CollectionPageState {
    const pageSize = pageData.size || 10
    const n =
        typeof pageData.number === 'number' && Number.isFinite(pageData.number)
            ? pageData.number
            : fallbackNumber
    let current = pagination.current
    let total = pagination.total
    if (pageData.number) {
        current = pageData.number
        total = pageData.last ? (n - 1) * pageData.size + rowCount : n * pageData.size + 1
    }
    if (pageData.totalCount) {
        total = pageData.totalCount
    }
    return {...pagination, pageSize, current, total}
}

export function syncPaginationFromFindResult(
    pagination: CollectionPageState,
    query: FilterRequest | PageRequest,
    rowCount: number,
): CollectionPageState {
    const querySize = typeof query.size === 'number' ? query.size : undefined
    const pageSize = pagination.pageSize ?? querySize ?? 10
    const queryNumber = typeof query.number === 'number' ? query.number : undefined
    const current = pagination.current ?? queryNumber ?? 1
    const total =
        rowCount < pageSize ? (current - 1) * pageSize + rowCount : current * pageSize + 1
    return {...pagination, pageSize, current, total}
}

function applyPagination(
    target: Ref<CollectionPagination | undefined>,
    next: CollectionPageState,
): void {
    const current = target.value
    if (current === false || current === undefined) {
        return
    }
    if (
        current.pageSize === next.pageSize &&
        current.current === next.current &&
        current.total === next.total
    ) {
        return
    }
    target.value = next
}

function isPageSearchService<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TPage extends ScrollPageResult<TEntity>,
    TId,
>(service: CollectionService<TBody, TEntity, TPage, TId>): service is PageSearchService<TEntity, TPage, TId> {
    return 'page' in service && typeof service.page === 'function'
}

function isFindSearchService<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TPage extends ScrollPageResult<TEntity>,
    TId,
>(service: CollectionService<TBody, TEntity, TPage, TId>): service is FindSearchService<TEntity, TId> {
    return 'find' in service && typeof service.find === 'function'
}

/**
 * 自定义取数：**替代 `service.find`**（列表型取数）。给了就以它为准，分页按返回行数推（同 `find` 那条路）。
 *
 * 用途：同一份声明在不同入口要打**不同接口** —— 例如「独立资源」在企业侧只能走
 * `/resource/find/enterprise`（`resource/find` 只给运营后台）⇒ 宿主换这一个函数即可，
 * 不必再造一个 `service` 类（`CollectionService` 的每个形态都还要 `get` / `exportData`，太重）。
 */
export type CollectionFetch<TEntity> = (request: FilterRequest) => Promise<RestResult<TEntity[]>>

export async function fetchCollectionData<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TPage extends ScrollPageResult<TEntity>,
    TId = TEntity[typeof SYSTEM_CONSTANT.ID_NAME],
>(options: {
    service: CollectionService<TBody, TEntity, TPage, TId>
    query: FilterRequest | PageRequest
    pagination: Ref<CollectionPagination | undefined>
    /** 自定义取数（可选）：给了就不看 `service` 的形态，一律按列表型处理 */
    fetch?: CollectionFetch<TEntity>
}): Promise<TEntity[]> {
    const {service, query, pagination, fetch} = options
    const data: TEntity[] = []

    if (fetch) {
        const result = await fetch(query)
        data.push(...(result.data || []))
        if (pagination.value === undefined) {
            pagination.value = false
        } else if (pagination.value !== false) {
            applyPagination(pagination, syncPaginationFromFindResult(pagination.value, query, data.length))
        }
    } else if (isPageSearchService(service)) {
        const number = typeof query.number === 'number' ? query.number : 1
        const result: RestResult<TPage> = await service.page({...query, number})
        data.push(...(result.data?.elements || []))
        if (result.data && pagination.value !== false && pagination.value != null) {
            applyPagination(
                pagination,
                syncPaginationFromPageResult(pagination.value, result.data, number, data.length),
            )
        }
    } else if (isFindSearchService(service)) {
        const result: RestResult<TEntity[]> = await service.find(query)
        data.push(...(result.data || []))
        if (pagination.value === undefined) {
            pagination.value = false
        } else if (pagination.value !== false) {
            applyPagination(pagination, syncPaginationFromFindResult(pagination.value, query, data.length))
        }
    }

    return data
}

export async function exportCollectionData<
    TBody extends BasicIdMetadata<TId>,
    TEntity extends TBody,
    TPage extends ScrollPageResult<TEntity>,
    TId = TEntity[typeof SYSTEM_CONSTANT.ID_NAME],
>(options: {
    service: CollectionService<TBody, TEntity, TPage, TId>
    query: FilterRequest | PageRequest
    records: TEntity[]
}): Promise<RestResult<void>> {
    if (options.records.length > 0) {
        const filter: FilterRequest = {}
        filter[`filter_[${SYSTEM_CONSTANT.ID_NAME}_in]`] = options.records.map(
            (record) => record[SYSTEM_CONSTANT.ID_NAME],
        )
        return options.service.exportData(filter)
    }
    return options.service.exportData(options.query)
}
