import type {Component} from 'vue'
import type {IdValueMetadata, NameValueEnumMetadata} from '@loncra/client/commons'
import {
    AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
    type PluginInstallGroup,
    type PluginPackageMetadata,
    type UserPluginInstallResult,
    type UserPluginMetadata,
    type UserPluginRequestBody,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../conversation'
import type {Self} from '../types'

export type WorkspaceScopeOption = (typeof AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE)[keyof typeof AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE]

export type PluginCardRecord = PluginPackageMetadata & {
  latestVersion?: string
  defaultUpdatePolicy?: NameValueEnumMetadata<number> | number
}

export interface PluginComponent {
  id: string
  label?: string
  icon: Component
  component: Component
}

export type PluginOverride = {id: string} & Partial<Omit<PluginComponent, 'id'>>

export interface AgentHubHandlers {
  onInstalled: (result: UserPluginInstallResult) => void
  onUninstalled: (event: UserPluginMetadata) => void
}

export interface AgentHubMarketProps {
  installs: UserPluginInstallResult[]
  self: Self | undefined
  workspaces: AgentConversationRecord[]
  timeText?: (unix?: number) => string
  onInstalled: AgentHubHandlers['onInstalled']
  onUninstalled: AgentHubHandlers['onUninstalled']
  pluginTypes?: IdValueMetadata<string, string>[]
}

export interface PluginCardSlotCtx {
  record: PluginCardRecord
}

export interface PluginAfterScopeSlotCtx {
  form: UserPluginRequestBody
  record: PluginCardRecord | undefined
  group: PluginInstallGroup | undefined
  submit: () => Promise<void>
}

export interface PluginWorkspaceExtraSlotCtx {
  workspace: AgentConversationRecord
  index: number
  record: PluginCardRecord | undefined
  form: UserPluginRequestBody
  group: PluginInstallGroup | undefined
}

export interface PluginCardSlots {
  title?: (ctx: PluginCardSlotCtx) => unknown
  after?: (ctx: PluginCardSlotCtx) => unknown
  afterModalScope?: (ctx: PluginAfterScopeSlotCtx) => unknown
  workspaceItemExtra?: (ctx: PluginWorkspaceExtraSlotCtx) => unknown
}
