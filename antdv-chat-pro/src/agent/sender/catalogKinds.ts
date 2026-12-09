import type {InstructionItem} from '@loncra/antdv-chat'
import {
    getEnumName,
    getEnumValue,
    isEnumValue,
    type NameValueEnumMetadata,
    YES_OR_NO_TYPE
} from '@loncra/client/commons'
import {AUTH_SERVER_OWNERSHIP} from '@loncra/client'
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    type BasicPluginWorkspaceMetadata,
    type PluginInstallStatusMetadata,
    type PluginPackageMetadata,
    type UserPluginInstallResponseBody,
    type WorkspacePluginInstallEntity,
} from '@loncra/client/ai'
import {PLUGIN_TRIGGER} from '../constants.ts'
import {type AgentConversationRecord, workspaceKind} from '../conversation'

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
    if (isEnumValue(row.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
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
    type: NameValueEnumMetadata<string> | string,
    scope: NameValueEnumMetadata<number> | number,
): InstructionItem {
    const targetType = getEnumValue(type)
    return {
        id: String(targetType + ':' + pluginPackage.id),
        value: pluginPackage.name,
        metadata: {
            trigger: PLUGIN_TRIGGER,
            group: targetType,
            groupLabel: getEnumName(type),
            slotPrefix: targetType,
            icon: pluginPackage.icon,
            packageId: pluginPackage.id,
            scope: getEnumValue(scope),
            status: item.status,
            exception: item.exception,
        },
    }
}

function groupInstalls(
    installs: UserPluginInstallResponseBody[],
    workspace: AgentConversationRecord,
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
    workspace: AgentConversationRecord,
): InstructionItem[] {
    const items: InstructionItem[] = []
    for (const list of groupInstalls(installs, workspace).values()) {
        list.sort((a, b) => a.order - b.order)
        for (const candidate of list) {
            if (isEnumValue(candidate.item.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
                const workspacePluginInstall = candidate.item.install as WorkspacePluginInstallEntity
                const workspaceInstall = (workspacePluginInstall.workspaces || []).find(uw => uw.id === workspace.id && workspaceKind(workspace) === getEnumValue(uw.value))
                if (isEnumValue(workspaceInstall?.enabled, YES_OR_NO_TYPE.YES)) {
                    const item = toCatalogItem(
                        workspaceInstall as BasicPluginWorkspaceMetadata,
                        candidate.item.pluginPackage,
                        candidate.item.install.type,
                        candidate.item.install.scope,
                    )
                    items.push(item)
                    break
                }
            } else if (isEnumValue(candidate.item.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL) && isEnumValue(candidate.item.install?.enabled, YES_OR_NO_TYPE.YES)) {
                const item = toCatalogItem(
                    candidate.item.install,
                    candidate.item.pluginPackage,
                    candidate.item.install.type,
                    candidate.item.install.scope,
                )
                items.push(item)
                break
            }
        }
    }
    return items
}
