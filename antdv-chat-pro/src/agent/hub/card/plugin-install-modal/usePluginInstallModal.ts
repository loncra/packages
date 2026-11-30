import {computed, ref, watch, type Ref} from 'vue'
import useApp from 'antdv-next/dist/app/useApp'
import {getEnumValue} from '@loncra/client/commons'
import {
  AgentHubService,
  AI_SERVER_PLUGIN_INSTALL_STATUS,
  AI_SERVER_PLUGIN_INSTALL_USER_SCOPE,
  AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
  type PluginInstallGroup,
  type UserPluginInstallResult,
  type UserPluginRequestBody,
} from '@loncra/client/ai'
import {scopeGroup, type WorkspaceMeta} from '../usePluginInstallActions'

export function usePluginInstallModal(options: {
  form: UserPluginRequestBody
  group: Ref<PluginInstallGroup | undefined>
  installs: Ref<UserPluginInstallResult[]>
  onInstalled: (result: UserPluginInstallResult) => void
  onUninstalled: (event: UserPluginRequestBody) => void
}) {
  const {form, group, installs, onInstalled, onUninstalled} = options
  const {message} = useApp()

  const scopedGroup = computed(() => scopeGroup(group.value, form.scope ?? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER))
  const scopedRow = computed(() => scopedGroup.value?.userAll ?? scopedGroup.value?.enterprise)
  const scopedSelected = computed(() => (scopedGroup.value?.workspaces ?? [])
    .map((item) => item.workspace)
    .filter((item): item is WorkspaceMeta => item != null))
  // 有 ALL 行看 ALL 行状态；纯 SPECIFIED 看各工作空间行（全启用才算开）
  const statusChecked = computed(() => {
    if (scopedRow.value != null) {
      return getEnumValue(scopedRow.value.status) === AI_SERVER_PLUGIN_INSTALL_STATUS.ACTIVATED
    }
    const rows = scopedGroup.value?.workspaces ?? []
    return rows.length > 0
      && rows.every((row) => getEnumValue(row.status) === AI_SERVER_PLUGIN_INSTALL_STATUS.ACTIVATED)
  })
  const statusLoading = ref(false)
  watch(installs, () => {
    statusLoading.value = false
  })

  async function toggleStatus(): Promise<void> {
    const checked = statusChecked.value
    statusLoading.value = true
    try {
      const result = await AgentHubService.updateInstallStatus({
        targetType: form.targetType,
        packageId: form.packageId,
        scope: form.scope ?? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER,
        status: checked ? AI_SERVER_PLUGIN_INSTALL_STATUS.DISABLED : AI_SERVER_PLUGIN_INSTALL_STATUS.ACTIVATED,
      })
      message.success(result.message)
      if (result.data != null) {
        onInstalled(result.data)
      }
    } finally {
      statusLoading.value = false
    }
  }

  async function uninstall(): Promise<void> {
    const row = scopedRow.value
    const body: UserPluginRequestBody = {
      targetType: form.targetType,
      packageId: form.packageId,
      scope: form.scope,
      workspaceScope: row != null
        ? AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL
        : AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.SPECIFIED,
    }
    if (row == null) {
      body.workspaces = scopedSelected.value
    }
    const result = await AgentHubService.uninstall(body)
    message.success(result.message)
    onUninstalled(body)
  }

  return {
    scopedRow,
    scopedSelected,
    statusChecked,
    statusLoading,
    toggleStatus,
    uninstall,
  }
}
