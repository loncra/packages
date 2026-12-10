import {getEnumValue, isEnumValue} from '@loncra/client/commons'
import {
    type AbstractUserPluginInstallSource,
    AgentHubService,
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    AI_SERVER_SKILL_UPDATE_POLICY,
    type BasicPluginWorkspaceMetadata,
    type PluginInstallStatusMetadata,
    type PluginPackageMetadata,
    type PluginPackageUpdatePolicyMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody,
    type UserUpdatePolicyPluginInstallMetadata,
    type WorkspacePluginInstallEntity,
} from '@loncra/client/ai'

import {compare, valid} from 'semver'
import type {CatalogExtrasCxt} from "./types.ts";

function isRecordUpgradeable(record: PluginPackageMetadata): boolean {
    const update: PluginPackageUpdatePolicyMetadata = record as PluginPackageUpdatePolicyMetadata
    return update.defaultUpdatePolicy != null
        && getEnumValue(update.defaultUpdatePolicy) === AI_SERVER_SKILL_UPDATE_POLICY.MANUAL
}

export function isUpgradePending(userInstall: UserPluginInstallResponseBody[], record: PluginPackageMetadata): boolean {
    return isRecordUpgradeable(record)
        && findUserInstall(userInstall, record).some((row) => isInstallOutdated(row, record))
}

export function findUserInstall(userInstall: UserPluginInstallResponseBody[], record: PluginPackageMetadata): UserPluginInstallResponseBody[] {
    return userInstall.filter(s => s.pluginPackage?.id === record.id)
}

export function isPluginInstallForm(value: PluginInstallStatusMetadata): boolean {
    return typeof value === 'object' && value !== null
        && 'packageId' in value
        && 'scope' in value
        && 'workspaces' in value
}


function isInstallOutdated(install: UserPluginInstallResponseBody, record: PluginPackageMetadata): boolean {
    const locked = releaseVersionOf(install)
    const latest = (record as PluginPackageUpdatePolicyMetadata).latestVersion
    if (locked == null || latest == null) {
        return false
    }
    if (valid(locked) == null || valid(latest) == null) {
        return locked !== latest
    }
    return compare(locked, latest) < 0
}

export function releaseVersionOf(body: UserPluginInstallResponseBody): string | undefined {
    if (isEnumValue(body.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL)) {
        return (body.install.metadata as UserUpdatePolicyPluginInstallMetadata).releaseVersion
    }
    const workspaces = (body.install as WorkspacePluginInstallEntity).workspaces ?? []
    if (workspaces.length > 0) {
        const versions = workspaces
            .map((s) => (s.metadata as UserUpdatePolicyPluginInstallMetadata).releaseVersion)
            .filter((version) => valid(version) != null)
            .sort(compare)
        return versions.at(0)
    }
}

export async function catalogExtrasInstall(ctx:CatalogExtrasCxt, update?:(source:AbstractUserPluginInstallSource) => void) {
    const body = ctx.userInstall as UserPluginRequestBody
    if (isEnumValue(ctx.userInstall.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
        const workspace = ctx.source as BasicPluginWorkspaceMetadata
        const find = body.workspaces.find(w=> w.id === workspace.id)
        if (!find) {
            return
        }
        update?.(find.metadata as AbstractUserPluginInstallSource)
    } else {
        update?.(body.metadata)
    }
    const result = await AgentHubService.install([body])
    if (result.data) {
        ctx.emit?.('pluginInstalled', result.data)
    }
    return result
}
