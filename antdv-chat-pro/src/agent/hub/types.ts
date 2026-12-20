import type {Component, SetupContext, VNode} from 'vue'
import type {IdNameValueMetadata} from '@loncra/client/commons'
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    type PluginInstallMetadata,
    type PluginInstallStatusMetadata,
    type PluginPackageMetadata,
    type UserPluginInstallMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginInstallSource,
    type UserPluginRequestBody,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../conversation'
import type {AgentChatEmits, Self} from '../types'
import {PLUGIN_INSTALL_MODAL_VARIANT_VALUE} from "./constants.ts";

export type WorkspaceScopeOption = (typeof AI_SERVER_PLUGIN_INSTALL_SCOPE)[keyof typeof AI_SERVER_PLUGIN_INSTALL_SCOPE]

export interface AgentHubPluginComponent {
    kind: string
    label?: string
    icon: Component
    component: Component,
    catalogExtras?:(ctx:CatalogExtrasCxt) => VNode
}

export interface CatalogExtrasCxt {
    userInstall:UserPluginInstallMetadata
    source:UserPluginInstallSource
    pkg:PluginPackageMetadata
    emit?: SetupContext<AgentChatEmits>['emit']
}

export type AgentHubPluginOverride = { kind: string } & Partial<Omit<AgentHubPluginComponent, 'kind'>>

export interface AgentHubHandlers {
    onInstalled: (result: UserPluginInstallResponseBody[]) => void
    onUninstalled: (event: PluginInstallMetadata) => void
}

export interface AgentHubMarketProps {
    installs: UserPluginInstallResponseBody[]
    self: Self | undefined
    workspaces: AgentConversationRecord[]
    timeText?: (unix?: number) => string
    onInstalled: AgentHubHandlers['onInstalled']
    onUninstalled: AgentHubHandlers['onUninstalled']
    id: string
}

export interface PluginAfterScopeSlotCtx {
    form: UserPluginRequestBody
    variant: PluginInstallModalVariant
    submit: () => Promise<void>
}

export interface PluginFormActiveStatusSlotCtx {
    metadata: PluginInstallStatusMetadata
    record: PluginPackageMetadata
}

export interface PluginWorkspaceExtraSlotCtx {
    workspace: IdNameValueMetadata<unknown>
    variant: PluginInstallModalVariant
    index: number
    form: UserPluginRequestBody
}

export interface PluginCardSlots {
    title?: (record: PluginPackageMetadata) => unknown
    after?: (record: PluginPackageMetadata) => unknown
    afterModalScope?: (ctx: PluginAfterScopeSlotCtx) => unknown
    formActiveStatus?:(ctx: PluginFormActiveStatusSlotCtx) => unknown
    workspaceItemExtra?: (ctx: PluginWorkspaceExtraSlotCtx) => unknown
}

export type PluginInstallModalVariant = (typeof PLUGIN_INSTALL_MODAL_VARIANT_VALUE)[keyof typeof PLUGIN_INSTALL_MODAL_VARIANT_VALUE]

export interface PluginModalCtx {
    title: string
    forms: UserPluginRequestBody[]
    open: boolean
    variant: PluginInstallModalVariant
}