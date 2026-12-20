import {type Component, computed, h, onMounted, ref, shallowRef, type VNode} from 'vue'
import type {UserPluginInstallResponseBody} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../conversation'
import type {Self} from '../types'
import {type AgentHubHandlers, type AgentHubMarketProps, type AgentHubPluginOverride} from './types.ts'
import {pluginTypeIcon} from './hubKinds'

interface AgentHubOption {
    value: string
    label: string
    icon: VNode
    component?: Component
    props: () => AgentHubMarketProps
}

export function useAgentHub(input: {
    overrides: AgentHubPluginOverride[]
    installs: () => UserPluginInstallResponseBody[]
    workspaces: () => AgentConversationRecord[]
    self: () => Self
    timeText?: () => ((unix?: number) => string) | undefined
    handlers: AgentHubHandlers
}) {
    const {overrides, installs, workspaces, self, timeText, handlers} = input
    const section = ref<string>('')
    const install = ref<boolean>(false)

    const options = shallowRef<AgentHubOption[]>([])

    const marketPropsOf = (id:string) => (): AgentHubMarketProps => ({
        installs: installs(),
        workspaces: workspaces(),
        self: self(),
        timeText: timeText?.(),
        onInstalled: handlers.onInstalled,
        onUninstalled: handlers.onUninstalled,
        id
    })

    function buildOptions(): AgentHubOption[] {
        const entries: AgentHubOption[] = []
        for (const plugin of overrides) {
            entries.push({
                value: plugin.kind,
                label: plugin.label ?? '',
                icon: h(plugin?.icon ?? pluginTypeIcon(plugin.kind)),
                component: plugin?.component,
                props: marketPropsOf(plugin.kind),
            })
        }
        return entries
    }

    onMounted(() => {
        install.value = true
        try {
            options.value = buildOptions()
            section.value = options.value.at(0)?.value ?? ''
        } finally {
            install.value = false
        }
    })

    const active = computed(() => options.value.find(p => p.value === section.value))
    return {
        options,
        section,
        install,
        active,
    }
}
