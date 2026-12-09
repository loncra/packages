import {getEnumValue, isEnumValue} from '@loncra/client/commons'
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    AI_SERVER_SKILL_UPDATE_POLICY,
    type PluginInstallStatusMetadata,
    type PluginPackageMetadata,
    type PluginPackageUpdatePolicyMetadata,
    type UserPluginInstallResponseBody,
    type UserUpdatePolicyPluginInstallMetadata,
    type WorkspacePluginInstallEntity,
} from '@loncra/client/ai'

import {compare, valid} from 'semver'
/*import type {PluginCardRecord} from './types'*/

/*export type WorkspaceMeta = NonNullable<UserPluginInstallResult['workspace']>*/


/*export function groupInstallsByPackageId(
    installs: UserPluginInstallResult[],
    record: PluginPackageMetadata,
): UserPluginInstallResult[] {
    /!*const groups = new Map<number, PluginInstallGroup>()
    for (const install of installs) {
      const packageId = install.pluginPackage?.id
      if (packageId == null || getEnumValue(install.targetType) !== targetType) {
        continue
      }
      const group = groups.get(packageId) ?? {workspaces: []}
      if (install.workspace != null) {
        // 带工作空间的安装行（USER+指定、ENTERPRISE+指定）一律按工作空间行归类
        group.workspaces.push(install)
      } else if (getEnumValue(install.scope) === AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE) {
        // enterprise 槽位只收 ENTERPRISE+所有工作空间 的整体行
        group.enterprise = install
      } else {
        group.userAll = install
      }
      groups.set(packageId, group)
    }
    return groups*!/
    return [];
}*/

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

/*export function workspaceRecordsOf(records: AgentConversationRecord[], ownership: number): AgentConversationRecord[] {
    return records
        .filter((item) => item.id != null && AGENT_WORKSPACE_TYPE_VALUE.includes(getEnumValue(item.type)))
        .filter((item) => isEnumValue(item.ownership, ownership))
}*/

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

/*export function releaseVersionOf(install: UserPluginInstallResult): string | undefined {
  return (install.metadata as UserPluginSkillMetadata).releaseVersion
}

function isInstallOutdated(install: UserPluginInstallResult, record: {id?: number, latestVersion?: string}): boolean {
  const locked = releaseVersionOf(install)
  return Boolean(locked) && locked !== record.latestVersion
}

function installRows(group: PluginInstallGroup | undefined): UserPluginInstallResult[] {
  return [
    group?.enterprise,
    group?.userAll,
    ...(group?.workspaces ?? []),
  ].filter((row): row is UserPluginInstallResult => row != null)
}

function isRecordUpgradeable(record: PluginCardRecord): boolean {
  return record.defaultUpdatePolicy != null
    && getEnumValue(record.defaultUpdatePolicy) === AI_SERVER_SKILL_UPDATE_POLICY.MANUAL
}

export function isUpgradePending(group: PluginInstallGroup | undefined, record: PluginCardRecord): boolean {
  return isRecordUpgradeable(record)
    && installRows(group).some((row) => isInstallOutdated(row, record))
}

export function hasInstallForScope(group: PluginInstallGroup | undefined, scope: number): boolean {
  if (group == null) {
    return false
  }
  return scope === AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE
    ? group.enterprise != null
      || group.workspaces.some((row) => getEnumValue(row.scope) === AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE)
    : group.userAll != null || group.workspaces.some((row) => getEnumValue(row.scope) === scope)
}*/

/*export function scopeGroup(group: PluginInstallGroup | undefined, scope: number): PluginInstallGroup | undefined {
  if (group == null) {
    return undefined
  }
  return {
    enterprise: scope === AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE ? group.enterprise : undefined,
    userAll: scope === AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER ? group.userAll : undefined,
    workspaces: group.workspaces.filter((row) => getEnumValue(row.scope) === scope),
  }
}

export function findPendingInstall(group: PluginInstallGroup | undefined): UserPluginInstallResult | undefined {
  return [...installRows(group)]
    .sort((a, b) => installStatusSeverity(b.status) - installStatusSeverity(a.status))[0]
}*/

/*export const INSTALL_SCOPE_TAG_META = {
  enterprise: {color: 'warning', icon: BankOutlined},
  personal: {color: 'success', icon: UserOutlined},
  workspace: {color: 'default', icon: FolderOutlined},
} as const

export type InstallScopeTagType = keyof typeof INSTALL_SCOPE_TAG_META*/

/*export function installScopeTagTypeOf(group: PluginInstallGroup | undefined): InstallScopeTagType {
  if (hasInstallForScope(group, AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE)) {
    return 'enterprise'
  }
  if (group?.userAll != null) {
    return 'personal'
  }
  return 'workspace'
}*/
