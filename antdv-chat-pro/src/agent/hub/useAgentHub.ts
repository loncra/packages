import {type Component, computed, h, onMounted, ref, shallowRef, type VNode} from 'vue'
import type {UserPluginInstallResponseBody} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../conversation'
import type {Self} from '../types'
import {type AgentHubHandlers, type AgentHubMarketProps, type PluginOverride} from './types.ts'
import {pluginTypeIcon} from './hubKinds'

interface AgentHubOption {
    value: string
    label: string
    icon: VNode
    component?: Component
    props: () => AgentHubMarketProps
}

/*const DEFAULT_PLUGINS: PluginComponent[] = [
    {
        id: AI_SERVER_PLUGIN_TYPE.MCP,
        icon: PLUGIN_TYPE_ICONS[AI_SERVER_PLUGIN_TYPE.MCP],
        component: McpMarket
    },
    {
        id: AI_SERVER_PLUGIN_TYPE.SKILL,
        icon: PLUGIN_TYPE_ICONS[AI_SERVER_PLUGIN_TYPE.SKILL],
        component: SkillMarket
    }/!*,
  {
    id: USER_INSTALLED_PLUGIN_NAME,
    icon: PLUGIN_TYPE_FALLBACK_ICON,
    component: InstalledPlugins
  }*!/
]

function mergePlugins(base: PluginComponent[], overrides: PluginOverride[]): PluginComponent[] {
    const merged = base.map(item => {
        const override = overrides.find(o => o.id === item.id)
        return override ? {...item, ...override} : item
    })
    for (const override of overrides) {
        if (override.component == null || merged.some(item => item.id === override.id)) {
            continue
        }
        merged.push({
            id: override.id,
            label: override.label,
            icon: override.icon ?? PLUGIN_TYPE_FALLBACK_ICON,
            component: override.component
        })
    }
    return merged
}*/

export function useAgentHub(input: {
    overrides: PluginOverride[]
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

    function buildOptions(/*enumData: IdValueMetadata<string, string>[]*/): AgentHubOption[] {
        //const plugins = mergePlugins(DEFAULT_PLUGINS, overrides)
        const entries: AgentHubOption[] = []
        for (const plugin of overrides) {
            entries.push({
                value: plugin.id,
                label: plugin.label ?? '',
                icon: h(plugin?.icon ?? pluginTypeIcon(plugin.id)),
                component: plugin?.component,
                props: marketPropsOf(plugin.id),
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
