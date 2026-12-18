import {ref, type Ref} from 'vue'
import useApp from 'antdv-next/dist/app/useApp'
import {
    AgentHubService,
    type PluginInstallMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody,
} from '@loncra/client/ai'
import type {FormInstance} from "antdv-next";

export function usePluginInstallModal(options: {
    forms: Ref<UserPluginRequestBody[]>
    preSubmitForm?:(form: UserPluginRequestBody) => void
    onInstalled: (result: UserPluginInstallResponseBody[]) => void
    onUninstalled: (event: PluginInstallMetadata) => void
}) {
    const {forms, onInstalled, onUninstalled, preSubmitForm} = options

    const {message} = useApp()
    const formsRef = ref<FormInstance[]>([])
    const spinning = ref(false)

    async function install(): Promise<void> {

        let flag = true
        for (const form of formsRef.value) {
            try {
                await form.validate()
            } catch (e) {
                flag = false
                break
            }
        }

        if (!flag) {
            return
        }

        spinning.value = true
        try {
            forms.value.forEach(form => preSubmitForm?.(form))
            const results = await AgentHubService.install(forms.value)
            const userInstalls = results.data || []
            message.success(results.message)
            onInstalled(userInstalls)
        } finally {
            spinning.value = false
        }
    }

    async function uninstall(form:PluginInstallMetadata) {
        spinning.value = true
        try {
            const result = await AgentHubService.uninstall(form)
            message.success(result.message)
            onUninstalled(form)
        } finally {
            spinning.value = false
        }
    }

    function registerFormRef(form:FormInstance | undefined) {
        if (!form) {
            return ;
        }
        formsRef.value.push(form)
    }

    return {
        registerFormRef,
        spinning,
        install,
        uninstall
    }
}
