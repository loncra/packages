import type {InstructionItem} from '@loncra/antdv-chat'
import {getEnumValue, isEnumValue, type NameValueEnumMetadata, YES_OR_NO_TYPE} from '@loncra/client/commons'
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

function toCatalogItem(
    item: PluginInstallStatusMetadata,
    pluginPackage: PluginPackageMetadata,
    type: NameValueEnumMetadata<string> | string,
    scope: NameValueEnumMetadata<number> | number,
): InstructionItem {
    const targetType = getEnumValue(type)
    return {
        id: String(pluginPackage.id),
        value: pluginPackage.name,
        metadata: {
            trigger: PLUGIN_TRIGGER,
            slotPrefix: targetType,
            icon: pluginPackage.icon,
            packageId: pluginPackage.id,
            scope: getEnumValue(scope),
            status: item.status,
            exception: item.exception,

        },
    }
}

function getPluginPackageId(body:UserPluginInstallResponseBody) {
    const targetType = getEnumValue(body.install.type)
    return String(targetType + ':' + body.pluginPackage.id)
}

export function groupInstalls(
    installs: UserPluginInstallResponseBody[],
    workspace: AgentConversationRecord,
): UserPluginInstallResponseBody[] {
    const grouped = new Map<string, UserPluginInstallResponseBody>()
    for (const item of installs) {
        if (!item.pluginPackage) {
            continue
        }
        if (isEnumValue(item.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
            const workspacePluginInstall = item.install as WorkspacePluginInstallEntity
            const workspaceInstall = (workspacePluginInstall.workspaces || []).find(uw => uw.id === workspace.id && workspaceKind(workspace) === getEnumValue(uw.value))
            if (!workspaceInstall) {
                continue
            }
        }
        const id = getPluginPackageId(item)
        const prev = grouped.get(id)
        if (!prev || item.order > prev.order) {
            grouped.set(id, item)
        }
    }
    return [...grouped.values()].sort((a, b) => b.order - a.order)
}

export function toCatalogItems(
    installs: UserPluginInstallResponseBody[],
    workspace: AgentConversationRecord,
): InstructionItem[] {
    const items: InstructionItem[] = []
    for (const i of groupInstalls(installs, workspace)) {
        if (isEnumValue(i.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
            const workspacePluginInstall = i.install as WorkspacePluginInstallEntity
            const workspaceInstall = (workspacePluginInstall.workspaces || []).find(uw => uw.id === workspace.id && workspaceKind(workspace) === getEnumValue(uw.value))
            if (isEnumValue(workspaceInstall?.enabled, YES_OR_NO_TYPE.YES)) {
                const item = toCatalogItem(
                    workspaceInstall as BasicPluginWorkspaceMetadata,
                    i.pluginPackage,
                    i.install.type,
                    i.install.scope,
                )
                items.push(item)
            }
        } else if (isEnumValue(i.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL) && isEnumValue(i.install?.enabled, YES_OR_NO_TYPE.YES)) {
            const item = toCatalogItem(
                i.install,
                i.pluginPackage,
                i.install.type,
                i.install.scope,
            )
            items.push(item)
        }
    }
    return items
}
