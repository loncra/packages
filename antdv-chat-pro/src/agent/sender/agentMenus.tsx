import {type Component, h} from 'vue'
import {type MenuItemType, Space} from 'antdv-next'
import {ApiOutlined, ProfileOutlined, QuestionCircleOutlined, RobotOutlined} from '@antdv-next/icons'
import {ICON_SELECT_AVATAR_MODE_VALUE, type IconFontRenderFn, IconSelect} from '@loncra/antdv'
import type {InstructionItem} from '@loncra/antdv-chat'
import type {ModelSettingEntity} from '@loncra/client/ai'
import {AI_SERVER_AGENT_CHAT_TYPE} from '@loncra/client/ai'
import {isEnumValue} from "@loncra/client";
import {pluginTypeIcon} from "../hub/hubKinds.ts";
import type {AgentHubPluginOverride} from "../hub/types.ts";
import {isCatalogItemDisabled} from "./senderKinds.ts";

export function catalogItemKey(item: InstructionItem): string {
    return String(item.metadata?.slotPrefix) + ':' + item.id
}

export function chatTypeIcon(key: string | number | undefined) {
    const type = Number(key)
    if (isEnumValue(type, AI_SERVER_AGENT_CHAT_TYPE.ASK)) {
        return QuestionCircleOutlined
    }
    if (isEnumValue(type, AI_SERVER_AGENT_CHAT_TYPE.PLAN)) {
        return ProfileOutlined
    }
    return RobotOutlined
}

type CatalogGroup = { label: string; icon: Component; children: MenuItemType[] }

function upsertCatalogGroup(
    groups: Map<string, CatalogGroup>,
    item: InstructionItem,
    plugins:AgentHubPluginOverride[]
): CatalogGroup | undefined {
    const slotPrefix = String(item.metadata?.slotPrefix ?? '')
    if (!slotPrefix) {
        return undefined
    }
    let bucket = groups.get(slotPrefix)
    if (!bucket) {
        const label = String(slotPrefix)
        const plugin = plugins.find(p => p.kind === label)
        if (!plugin) {
            return undefined
        }
        bucket = {
            label: plugin.label as string,
            icon: plugin.icon ?? pluginTypeIcon(slotPrefix),
            children: [],
        }
        groups.set(slotPrefix, bucket)
    }
    return bucket
}

export function toCatalogMenuItems(items: InstructionItem[], plugins:AgentHubPluginOverride[]): MenuItemType[] {
    const groups = new Map<string, CatalogGroup>()
    for (const item of items) {
        const bucket = upsertCatalogGroup(groups, item, plugins)
        if (!bucket) {
            continue
        }

        bucket.children.push({
            key: catalogItemKey(item),
            label: item.value,
            disabled: isCatalogItemDisabled(item),
            icon: () => (
                <IconSelect
                    preview
                    size={"small"}
                    value={String(item.metadata?.icon || ICON_SELECT_AVATAR_MODE_VALUE.INPUT + item.value)}
                />
            ),

        })
    }
    return Array.from(groups.entries()).map(([key, group]) => ({
        type: 'group' as const,
        key,
        label: h(Space, {}, () => [h(group.icon), h('span', {}, group.label)]),
        children: group.children,
    }))
}

export function toModelMenuItems(rows: ModelSettingEntity[], iconFontRender: IconFontRenderFn): MenuItemType[] {
    const groups = new Map<string, { label: string; icon?: string; children: MenuItemType[] }>()
    for (const item of rows) {
        const group = upsertModelGroup(groups, item)
        const icon = item.icon
        group.children.push({
            key: String(item.id),
            label: item.name,
            icon: icon ? () => iconFontRender(icon) : () => h(ApiOutlined),
        })
    }
    return Array.from(groups.entries()).map(([code, group]) => ({
        type: 'group' as const,
        key: code,
        label: h(Space, {}, () => [group.icon ? iconFontRender(group.icon) : null, h('span', {}, group.label)]),
        children: group.children,
    }))
}

function upsertModelGroup(
    groups: Map<string, { label: string; icon?: string; children: MenuItemType[] }>,
    item: ModelSettingEntity,
) {
    const code = item.manufacturer?.code || 'unknown'
    let group = groups.get(code)
    if (!group) {
        const icon = item.manufacturer?.metadata?.icon
        group = {label: item.manufacturer?.name || '', icon: typeof icon === 'string' ? icon : undefined, children: []}
        groups.set(code, group)
    }
    return group
}
