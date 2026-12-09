import {computed, h, type Ref} from 'vue'
import {Tag} from 'antdv-next'
import type {SlotConfigType} from '@antdv-next/x/dist/sender/interface'
import type {InstructionItem, InstructionMeasure, InstructionSenderHandle} from '@loncra/antdv-chat'
import type {InstructionBlock} from '@loncra/chat-core'
import {
    getEnumName,
    getEnumValue,
    type IdValueMetadata,
    isEnumValue,
    type NameValueEnumMetadata,
    YES_OR_NO_TYPE
} from '@loncra/client/commons'
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    type BasicPluginWorkspaceMetadata,
    type PluginInstallStatusMetadata,
    type PluginPackageMetadata,
    type UserPluginInstallResponseBody,
    type WorkspacePluginInstallEntity,
} from '@loncra/client/ai'
import {pluginTypeIcon} from '../hub/hubKinds'
import {type AgentConversationRecord, workspaceKind} from '../conversation'
import type {AgentSenderExpose} from './types.ts'
import {AUTH_SERVER_OWNERSHIP} from "@loncra/client";

export const TRIGGER = '/'

function matchesWorkspace(item: UserPluginInstallResponseBody, workspace: AgentConversationRecord): boolean {
    const workspacePluginInstall = item.install as WorkspacePluginInstallEntity
    return (workspacePluginInstall.workspaces || []).some((uw) => uw.id === workspace.id && workspaceKind(workspace) === getEnumValue(uw.value))
}

function appliesToWorkspace(
    row: UserPluginInstallResponseBody,
    workspace: AgentConversationRecord,
): boolean {
    if (isEnumValue(row.install.ownership, AUTH_SERVER_OWNERSHIP.ENTERPRISE) && !isEnumValue(workspace.ownership, AUTH_SERVER_OWNERSHIP.ENTERPRISE)) {
        return false
    }
    if (isEnumValue(row.install.scope,AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
        return matchesWorkspace(row, workspace)
    }
    return true
}

function layerOrder(item: UserPluginInstallResponseBody): number {
    return isEnumValue(item.install.ownership, AUTH_SERVER_OWNERSHIP.ENTERPRISE) ? 0 : 1
}

function toCatalogItem(
    item: PluginInstallStatusMetadata,
    pluginPackage: PluginPackageMetadata,
    type:NameValueEnumMetadata<string> | string,
    scope:NameValueEnumMetadata<number> | number
): InstructionItem {
    const targetType = getEnumValue(type)
    return {
        id: String(targetType + ':' + pluginPackage.id),
        value: pluginPackage.name,
        metadata: {
            trigger: TRIGGER,
            group: targetType,
            groupLabel: getEnumName(type),
            slotPrefix: targetType,
            icon: pluginPackage.icon,
            packageId: pluginPackage.id,
            scope: getEnumValue(scope),
            status:item.status,
            exception:item.exception,
        },
    }
}

/*function pickActive(
    list: { item: UserPluginInstallResponseBody; order: number }[],
): { item: UserPluginInstallResponseBody; order: number } | undefined {
    //let active = list[0]
    for (const candidate of list) {
        if (isEnumValue(candidate.item.install.enabled, YES_OR_NO_TYPE.YES)) {
            return candidate
        }
    }
    //return active
}*/

function groupInstalls(
    installs: UserPluginInstallResponseBody[],
    workspace:AgentConversationRecord,
): Map<string, { item: UserPluginInstallResponseBody; order: number }[]> {
    const grouped = new Map<string, { item: UserPluginInstallResponseBody; order: number }[]>()
    for (const item of installs) {
        if (!item.pluginPackage || !appliesToWorkspace(item, workspace)) {
            continue
        }
        const targetType = getEnumValue(item.install.type)
        const id = String(targetType + ':' + item.pluginPackage.id)
        const list = grouped.get(id) ?? []
        list.push({item, order: layerOrder(item)})
        grouped.set(id, list)
    }
    return grouped
}

export function toCatalogItems(
    installs: UserPluginInstallResponseBody[],
    workspace: AgentConversationRecord
): InstructionItem[] {

    const items: InstructionItem[] = []
    for (const list of groupInstalls(installs, workspace).values()) {
        list.sort((a, b) => a.order - b.order)
        for (const candidate of list) {
            if (isEnumValue(candidate.item.install.scope,AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
                const workspacePluginInstall = candidate.item.install as WorkspacePluginInstallEntity
                const workspaceInstall = (workspacePluginInstall.workspaces || []).find(uw => uw.id === workspace.id && workspaceKind(workspace) === getEnumValue(uw.value))
                if (isEnumValue(workspaceInstall?.enabled, YES_OR_NO_TYPE.YES)) {
                    const item = toCatalogItem(
                        workspaceInstall as BasicPluginWorkspaceMetadata,
                        candidate.item.pluginPackage,
                        candidate.item.install.type,
                        candidate.item.install.scope
                    )
                    items.push(item)
                    break
                }
            } else if (isEnumValue(candidate.item.install.scope,AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL) && isEnumValue(candidate.item.install?.enabled, YES_OR_NO_TYPE.YES)) {
                const item = toCatalogItem(
                    candidate.item.install,
                    candidate.item.pluginPackage,
                    candidate.item.install.type,
                    candidate.item.install.scope
                )
                items.push(item)
                break
            }
        }
    }
    return items
}

export function useAgentInstructionSlots(options: {
    senderRef: Ref<AgentSenderExpose | undefined>
    catalogItems: Ref<InstructionItem[]>
}) {
    const {senderRef, catalogItems} = options

    function instructionSlot(block: InstructionBlock): SlotConfigType {
        return {
            type: 'custom',
            key: block.id,
            props: {slotKind: 'instruction', defaultValue: block.value, prefix: block.prefix},
            customRender: (value: IdValueMetadata<string, string>, _onChange, _slotProps, item) => {
                const slotKey = 'key' in item && item.key ? item.key : ''
                const prefix = item.type === 'custom'
                    ? String((item.props as { prefix?: string } | undefined)?.prefix ?? '')
                    : ''
                const icon = pluginTypeIcon(prefix.replace('/', ''))
                return h(Tag, {key: slotKey, variant: 'outlined'}, {
                    icon: icon ? () => h(icon) : undefined,
                    default: () => value.value,
                })
            },
        }
    }

    function findCatalogItem(key: string | number): InstructionItem | undefined {
        const raw = String(key)
        const separator = raw.indexOf(':')
        if (separator < 0) {
            return undefined
        }
        const group = raw.slice(0, separator)
        const id = raw.slice(separator + 1)
        return catalogItems.value.find((item) => item.metadata?.group === group && item.id === id)
    }

    function insertCatalogItem(option: InstructionItem, measure?: InstructionMeasure): void {
        const sender = senderRef.value?.getSender()
        if (!sender) {
            return
        }
        const slotPrefix = String(option.metadata?.slotPrefix ?? measure?.prefix ?? '')
        if (!slotPrefix) {
            return
        }
        const block = instructionSlot({
            id: crypto.randomUUID(),
            type: 'custom',
            slotKind: 'instruction',
            value: {id: String(option.id ?? ''), value: option.value},
            prefix: slotPrefix,
        })
        if (measure) {
            sender.insert([block, {type: 'text', value: ' '}], 'cursor', measure.prefix + measure.keyword)
            return
        }
        sender.insert([block, {type: 'text', value: ' '}], 'cursor')
    }

    function createInstructionSlot(option: InstructionItem, measure: InstructionMeasure): object {
        return instructionSlot({
            id: crypto.randomUUID(),
            type: 'custom',
            slotKind: 'instruction',
            value: option as unknown as IdValueMetadata<string, string>,
            prefix: String(option.metadata?.slotPrefix ?? measure.prefix),
        })
    }

    function senderInsertInstruction(
        sender: InstructionSenderHandle,
        block: object,
        measure: InstructionMeasure,
    ): void {
        sender.insert([block, {type: 'text', value: ' '}], 'cursor', measure.prefix + measure.keyword)
    }

    const instructionMap = computed(() => ({
        [TRIGGER]: catalogItems.value.filter((item) => item.metadata?.trigger === TRIGGER),
    }))

    return {
        instructionSlot,
        findCatalogItem,
        insertCatalogItem,
        createInstructionSlot,
        senderInsertInstruction,
        instructionMap,
    }
}
