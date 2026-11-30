import {computed, reactive, ref, type Ref} from 'vue'
import {getEnumValue, type IdValueMetadata} from '@loncra/client/commons'
import {
  AGENT_WORKSPACE_TYPE_VALUE,
  AI_SERVER_EXECUTION_CHANNEL,
  AI_SERVER_PLUGIN_INSTALL_USER_SCOPE,
  AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
  type ExecutionChannel,
  type PluginInstallGroup,
  type UserPluginRequestBody,
  type UserPluginInstallResult,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../../conversation'
import type {PluginCardRecord} from '../types'
import {
  groupInstallsByPackageId,
  hasInstallForScope,
  releaseVersionOf,
  scopeGroup,
} from '../installGroupKinds'

function workspaceScopeOf(
  row: UserPluginInstallResult | undefined,
  specified: UserPluginInstallResult[],
): number {
  if (row != null) {
    return getEnumValue(row.workspaceScope) === AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.SPECIFIED
      ? AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.SPECIFIED
      : AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL
  }
  return specified.length > 0
    ? AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.SPECIFIED
    : AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL
}

export function workspaceRecordsOf(records: AgentConversationRecord[], ownership: number): AgentConversationRecord[] {
  return records
    .filter((item) => item.id != null && AGENT_WORKSPACE_TYPE_VALUE.includes(getEnumValue(item.type)))
    .filter((item) => (getEnumValue(item.ownership) ?? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER) === ownership)
}

function channelOfWorkspace(workspaces: Ref<AgentConversationRecord[]>, id: string): ExecutionChannel {
  const kind = getEnumValue(workspaces.value.find((item) => item.id === id)?.metadata?.kind)
  return kind === AI_SERVER_EXECUTION_CHANNEL.CLIENT
    ? AI_SERVER_EXECUTION_CHANNEL.CLIENT
    : AI_SERVER_EXECUTION_CHANNEL.CLOUD
}

function workspaceEntryOf(options: {
  installForm: UserPluginRequestBody
  workspaces: Ref<AgentConversationRecord[]>
  group: PluginInstallGroup | undefined
  installPackage: PluginCardRecord | undefined
  id: string
}): IdValueMetadata<string, ExecutionChannel> {
  const {installForm, workspaces, group, installPackage, id} = options
  const scoped = group == null ? undefined : scopeGroup(group, installForm.scope ?? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER)
  const installRow = scoped?.workspaces.find((item) => String(item.workspace?.id) === id)
  const releaseVersion = (installRow != null ? releaseVersionOf(installRow) : undefined) ?? installPackage?.latestVersion
  return {id, value: channelOfWorkspace(workspaces, id), metadata: releaseVersion == null ? undefined : {releaseVersion}}
}

export function usePluginInstallForm(options: {
  targetType: string
  installs: Ref<UserPluginInstallResult[]>
  workspaces: Ref<AgentConversationRecord[]>
}) {
  const {targetType, installs, workspaces} = options
  const installOpen = ref(false)
  const installPackage = ref<PluginCardRecord>()
  // 组数据按 packageId 从最新 installs 派生，宿主刷新后弹窗数据自动回流（不存快照）
  const installGroup = computed<PluginInstallGroup | undefined>(() => {
    if (installPackage.value?.id == null) {
      return undefined
    }
    const group = groupInstallsByPackageId(installs.value, targetType).get(installPackage.value.id)
    if (group == null || ownershipLocked.value == null) {
      return group
    }
    // 锁定归属的新装只看目标 scope：无安装记录即视为未安装（走表单形态）
    const scoped = scopeGroup(group, ownershipLocked.value)
    return scoped?.userAll != null || scoped?.enterprise != null || (scoped?.workspaces?.length ?? 0) > 0
        ? scoped
        : undefined
  })
  const ownershipLocked = ref<number>()
  const installForm = reactive<UserPluginRequestBody>({
    targetType,
    packageId: 0,
    scope: AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER,
    workspaceScope: AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL,
    workspaces: [],
    metadata: {},
  })

  function constructMetadata(
    row: UserPluginInstallResult | undefined,
    specified: UserPluginInstallResult[],
  ): Record<string, unknown> {
    const metadataRow = row ?? specified[0]
    const metadata = {...(metadataRow?.metadata as Record<string, unknown> | undefined) ?? {}}
    const latestVersion = installPackage.value?.latestVersion
    if (row == null && latestVersion != null) {
      metadata.releaseVersion = latestVersion
    }
    return metadata
  }

  function constructWorkspaces(specified: UserPluginInstallResult[]): IdValueMetadata<string, ExecutionChannel>[] {
    const latestVersion = installPackage.value?.latestVersion
    return specified
      .filter((item) => item.workspace?.id != null)
      .map((item) => {
        const id = String(item.workspace!.id)
        const releaseVersion = releaseVersionOf(item) ?? latestVersion
        return {id, value: channelOfWorkspace(workspaces, id), metadata: releaseVersion == null ? undefined : {releaseVersion}}
      })
  }

  function constructForm(group: PluginInstallGroup | undefined, ownership: number): void {
    const scoped = group == null ? undefined : scopeGroup(group, ownership)
    const row = scoped?.userAll ?? scoped?.enterprise
    const specified = scoped?.workspaces ?? []

    installForm.targetType = targetType
    installForm.packageId = installPackage.value!.id!
    installForm.scope = ownership
    installForm.workspaceScope = workspaceScopeOf(row, specified)
    installForm.workspaces = constructWorkspaces(specified)

    installForm.metadata = constructMetadata(row, specified)
  }

  function onOwnershipChange(ownership: number): void {
    constructForm(installGroup.value, ownership)
  }

  function onInstall(record: PluginCardRecord): void {
    if (record.id == null) {
      return
    }
    installPackage.value = record
    ownershipLocked.value = undefined
    constructForm(undefined, AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER)
    installOpen.value = true
  }

  function onInstallOwnership(record: PluginCardRecord, ownership: number): void {
    if (record.id == null) {
      return
    }
    installPackage.value = record
    ownershipLocked.value = ownership
    constructForm(undefined, ownership)
    installOpen.value = true
  }

  function onManage(record: PluginCardRecord): void {
    installPackage.value = record
    const group = installGroup.value
    if (group == null) {
      return
    }
    ownershipLocked.value = undefined
    constructForm(
      group,
      hasInstallForScope(group, AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER)
        ? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER
        : AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE,
    )
    installOpen.value = true
  }

  function toggleWorkspace(id: string, checked: boolean): void {
    const index = installForm.workspaces!.findIndex((item) => item.id === id)
    if (checked && index < 0) {
      installForm.workspaces!.push(
        workspaceEntryOf({installForm, workspaces, group: installGroup.value, installPackage: installPackage.value, id}),
      )
      return
    }
    if (!checked && index >= 0) {
      installForm.workspaces!.splice(index, 1)
    }
  }

  return {
    installOpen,
    installPackage,
    installGroup,
    ownershipLocked,
    installForm,
    onInstall,
    onInstallOwnership,
    onOwnershipChange,
    onManage,
    toggleWorkspace,
  }
}
