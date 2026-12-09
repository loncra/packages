import {type Component, h} from 'vue'
import {type AvatarProps, Badge, type BadgeProps, Space, Tag, Tooltip} from 'antdv-next'
import {ICON_SELECT_AVATAR_MODE_VALUE, IconSelect, type IconSelectProps} from '@loncra/antdv'
import {EXECUTE_STATUS_TYPE, getEnumName, getEnumValue, type NameValueEnumMetadata,} from '@loncra/client/commons'
import {
    BankOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    ExclamationCircleOutlined,
    SyncOutlined,
    UserOutlined
} from "@antdv-next/icons";

/**
 * 纯格式化 + **单元格渲染**都在这一个文件里（单函数不单独建文件）。
 *
 * 字节大小过去在 `@loncra/client/commons`、宿主 `utils/fileUtils.ts` 各有一份 —— 现在**只留这一份**，
 * 宿主那边改成从 pro 转出。
 */

/**
 * 用实际数量替换文案里的 `{count}` 占位符
 *
 * @param template - 含 `{count}` 占位符的文案
 * @param count - 实际数量
 */
export function withCount(template: string, count: number): string {
    return template.replace('{count}', String(count))
}

/**
 * 格式化字节大小为可读的字符串：按 1024 进制换算成合适的单位（bytes / KB / MB / GB …）。
 *
 * @example
 * ```typescript
 * byteFormat(1024) // "1 KB"
 * byteFormat(1536) // "1.5 KB"
 * byteFormat(1048576) // "1 MB"
 * ```
 */
export function byteFormat(bytes: number): string {
    // 检查输入是否为有效数字
    if (isNaN(bytes)) {
        return ''
    }
    // 单位数组
    const symbols = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
    // 计算对数值以确定使用哪个单位（以 2 为底）
    let exp = Math.floor(Math.log(bytes) / Math.log(2))
    if (exp < 1) {
        exp = 0
    }
    // 确定单位索引（每 10 位对应对数表示一个单位）
    const i = Math.floor(exp / 10)
    // 转换为对应单位的数值
    let formattedBytes = bytes / Math.pow(2, 10 * i)

    // 如果小数部分过长，保留两位小数
    if (formattedBytes.toString().length > formattedBytes.toFixed(2).toString().length) {
        formattedBytes = Number(formattedBytes.toFixed(2))
    }
    return formattedBytes + ' ' + symbols[i]
}

// #region 单元格渲染：同一个值在不同取值下画不同内容

/**
 * 图标怎么画由**宿主注入**：包不认宿主的 `IconFont` 组件，也不替业务决定画哪个图标。
 * 类型直接复用 `IconSelect` 的 `iconRender`（同一个口径，不另造一份）。
 */
export type IconRender = NonNullable<IconSelectProps['iconRender']>

/** 带执行状态的记录（`BatchMessageEntity`、导出记录都是这个形状） */
export interface ExecuteStatusRecord {
    executeStatus?: NameValueEnumMetadata<number> | number
    exception?: string
}

/**
 * 执行状态 → 状态点（`a-badge` 的 `status`）。
 *
 * 后端一个枚举、蚂蚁五个状态点 ⇒ **多对一**：
 * `PENDING` → default；`PROCESSING` / `RETRYING` → processing；`SUCCESS` → success；
 * `IGNORE` / `UNKNOWN` → warning；`FAILURE` → error。
 *
 * 改外观只动这一张表；它与宿主的图标字体无关 ⇒ 这个单元格**不需要宿主的图标渲染**。
 */
const EXECUTE_STATUS_BADGE: Record<number, BadgeProps['status']> = {
    [EXECUTE_STATUS_TYPE.PENDING]: 'default',
    [EXECUTE_STATUS_TYPE.PROCESSING]: 'processing',
    [EXECUTE_STATUS_TYPE.SUCCESS]: 'success',
    [EXECUTE_STATUS_TYPE.RETRYING]: 'processing',
    [EXECUTE_STATUS_TYPE.IGNORE]: 'default',
    [EXECUTE_STATUS_TYPE.FAILURE]: 'error',
    [EXECUTE_STATUS_TYPE.UNKNOWN]: 'warning',
}

export const OWNERSHIP_TAG_METADATA = {
    ENTERPRISE: {status: 'warning', icon: BankOutlined},
    PERSONAL: {status: 'success', icon: UserOutlined},
} as const

const TAG_STATUS_METADATA: { status: BadgeProps['status'], icon: Component }[] = [
    {status: 'success', icon: CheckCircleOutlined},
    {status: 'processing', icon: SyncOutlined},
    {status: 'warning', icon: ExclamationCircleOutlined},
    {status: 'error', icon: CloseCircleOutlined},
    {status: 'default', icon: ClockCircleOutlined},
]

/**
 * 执行状态单元格：**状态点 + 状态名**（`a-badge`）。
 *
 * 失败（`error`）且带 `exception` 时，整块外面套 `Tooltip` 显示异常原因 —— 不再另塞一个图标。
 *
 * 没有值（`null` / `undefined`，如刚建好还没跑过的记录）⇒ 返回 `undefined`（不认领这一格，
 * 交回表格自己渲染）。⚠️ 只能判 `== null`：**`PROCESSING` 的值是 `0`**，用 `!value` 会把"处理中"吞掉。
 */
export function executeStatusCell() {
    return (_value: unknown, record: ExecuteStatusRecord) => executeStatusBadge(record)
}

export function executeStatusBadge(record: ExecuteStatusRecord) {
    if (record.executeStatus == null) {
        return undefined
    }
    const status = EXECUTE_STATUS_BADGE[Number(getEnumValue(record.executeStatus))] ?? 'default'
    const badge = h(Badge, {status, text: getEnumName(record.executeStatus)})
    if (status !== 'error' || !record.exception) {
        return badge
    }
    return h(Tooltip, {title: record.exception}, {default: () => badge})
}

export function executeStatusTag(record: ExecuteStatusRecord) {
    if (record.executeStatus == null) {
        return undefined
    }

    const status = EXECUTE_STATUS_BADGE[Number(getEnumValue(record.executeStatus))] ?? 'default'
    const data = TAG_STATUS_METADATA.find(item => item.status === status)
    const tag = h(
        Tag,
        {
            icon: data?.icon == null ? undefined : h(data.icon),
            color:status
        },
        {
            default: () => getEnumName(record.executeStatus)
        }
    )
    if (!record.exception) {
        return tag
    }
    return h(Tooltip, {title: record.exception}, {default: () => tag})
}

/**
 * 图标 + 名称单元格（企业 / 插件 / 技能包那一列都长这样）。
 * 没图标时退化为名称首字（`IconSelect` 的 `INPUT` 形态）。
 *
 * `size` 是 `IconSelect` 的 prop，最终落在 `Avatar` 上；不传 = `Avatar` 默认（32px）。
 */
export function iconNameCell<TRecord>(options: {
    renderIcon: IconRender
    nameOf: (record: TRecord) => string
    iconOf?: (record: TRecord) => string | undefined
    size?: AvatarProps['size']
}) {
    return (_value: unknown, record: TRecord) => {
        const name = options.nameOf(record)
        // 同上：组件的 children 走 slots，别直接给数组
        return h(Space, null, {
            default: () => [
                h(IconSelect, {
                    preview: true,
                    size: options.size,
                    iconRender: options.renderIcon,
                    value: options.iconOf?.(record) || ICON_SELECT_AVATAR_MODE_VALUE.INPUT + name,
                }),
                name,
            ],
        })
    }
}

// #endregion
