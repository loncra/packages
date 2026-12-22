import {computed, ref, type Ref} from 'vue'
import {
    AGENT_WORKSPACE_TYPE_VALUE,
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    type PluginPackageMetadata,
    type UserPluginInstallMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody,
    type WorkspacePluginInstallEntity,
} from '@loncra/client/ai'
import {type AgentConversationRecord, workspaceKind} from '../../conversation'
import {PLUGIN_INSTALL_MODAL_VARIANT_VALUE} from "../constants.ts";
import type {PluginModalCtx} from "../types.ts";
import {
    getEnumValue,
    type IdNameValueMetadata,
    isEnumValue,
    type NameValueEnumMetadata,
    YES_OR_NO_TYPE
} from "@loncra/client";

export function usePluginInstallForm(options: {
    pluginType: string
    userInstalls: Ref<UserPluginInstallResponseBody[]>
    workspaces: Ref<AgentConversationRecord[]>
    constructInstallFormData?: (installForm: UserPluginRequestBody, record: PluginPackageMetadata) => void
}) {
    const {userInstalls, pluginType, constructInstallFormData, workspaces} = options
    const modalCtx = ref<PluginModalCtx>(createModalCtx(''))

    const mergeWorkspaces = computed<IdNameValueMetadata<NameValueEnumMetadata<string> | string>[]>(() => {
        const userWorkspaceInstalls = userInstalls.value
            .filter(install => isEnumValue(install.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED))
            .flatMap(s => (s.install as WorkspacePluginInstallEntity).workspaces ?? [])

        const result:IdNameValueMetadata<NameValueEnumMetadata<string> | string>[] = workspaces.value
            .filter(workspace => AGENT_WORKSPACE_TYPE_VALUE.includes(getEnumValue(workspace.type)))
            .map(workspace => ({
                id:workspace.id as string,
                value:workspaceKind(workspace),
                ownership: workspace.ownership,
                name:workspace.name ?? '',
                tone:workspace.tone,
            }))
        for (const idNameValue of result) {
            const userInstall = userWorkspaceInstalls.find(uw => uw.id === idNameValue.id && getEnumValue(uw.value) === getEnumValue(idNameValue.value))
            if (!userInstall) {
                continue
            }
            idNameValue.status = userInstall.status
            idNameValue.enabled = userInstall.enabled
            idNameValue.exception = userInstall.exception
            idNameValue.metadata = userInstall.metadata || {}
        }
        return result
    })

    const showAction = function(form:UserPluginRequestBody) {

        return modalCtx.value.variant === PLUGIN_INSTALL_MODAL_VARIANT_VALUE.MANAGE &&
            userInstalls.value.some((body) =>
                body.pluginPackage?.id === form.packageId
                    && getEnumValue(body.install.ownership) === getEnumValue(form.ownership)
                    && getEnumValue(body.install.scope) === getEnumValue(form.scope),
            )
    }

    function createModalCtx(title?: string) {
        return {
            title: title || '',
            open: false,
            forms: [],
            variant: PLUGIN_INSTALL_MODAL_VARIANT_VALUE.MANAGE
        }
    }

    function onInstall(record: PluginPackageMetadata, ownership?: number): void {
        modalCtx.value = createModalCtx()
        const form = constructInstallForm(record.id as number, ownership)
        constructInstallFormData?.(form, record)
        modalCtx.value.forms.push(form)
        modalCtx.value.open = true
        modalCtx.value.variant = PLUGIN_INSTALL_MODAL_VARIANT_VALUE.INSTALL
        modalCtx.value.title = record.name
    }

    function constructInstallForm(
        packageId: number,
        ownership?: number,
    ): UserPluginRequestBody {
        return {
            status: -1,
            type: pluginType,
            packageId,
            ownership,
            enabled: YES_OR_NO_TYPE.YES,
            scope: AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL,
            workspaces: [],
            metadata: {}
        }
    }

    function onManage(record: PluginPackageMetadata) {
        modalCtx.value = createModalCtx()
        const installs: UserPluginInstallResponseBody[] = userInstalls.value.filter(s => s.pluginPackage?.id === record.id)
        for (const i of installs) {
            const form:UserPluginRequestBody = constructInstallForm(record.id as number, getEnumValue(i.install.ownership))
            form.scope = i.install.scope
            if (isEnumValue(i.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL)) {
                const target = i.install as UserPluginInstallMetadata
                form.enabled = target.enabled || YES_OR_NO_TYPE.YES
                form.metadata =  {...target.metadata || {}}
                form.status = target.status
                form.exception = target.exception
            } else if (isEnumValue(i.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
                const target = i.install as WorkspacePluginInstallEntity
                form.workspaces = (target.workspaces ?? []).map((workspace) => ({
                    ...workspace,
                    metadata: {...workspace.metadata},
                }))
            }

            constructInstallFormData?.(form, record)
            modalCtx.value.forms.push(form)
        }

        modalCtx.value.open = true
        modalCtx.value.title = record.name
        modalCtx.value.variant = PLUGIN_INSTALL_MODAL_VARIANT_VALUE.MANAGE
    }

    return {
        modalCtx,
        mergeWorkspaces,
        showAction,
        onManage,
        onInstall
    }
}
