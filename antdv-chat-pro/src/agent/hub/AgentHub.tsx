import {computed, defineComponent, h, type PropType} from 'vue'
import {Divider, Segmented, Spin} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import type {PluginInstallMetadata, UserPluginInstallResponseBody} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../conversation'
import type {Self} from '../types'
import useStyle, {AGENT_HUB_PREFIX} from './style'
import type {AgentHubPluginOverride} from './types.ts'
import {useAgentHub} from './useAgentHub.ts'

const AgentHub = defineComponent({
    name: 'LAgentHub',
    props: {
        installs: {type: Array as PropType<UserPluginInstallResponseBody[]>, default: () => []},
        workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
        self: {type: Object as PropType<Self>, required: true},
        plugins: {type: Array as PropType<AgentHubPluginOverride[]>, default: () => []},
        timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
    },
    emits: {
        installed: (_result: UserPluginInstallResponseBody[]) => true,
        uninstalled: (_event: PluginInstallMetadata) => true,
    },
    setup(props, {emit}) {
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-hub', AGENT_HUB_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const {
            options,
            section,
            install,
            active,
        } = useAgentHub({
            overrides: props.plugins,
            installs: () => props.installs,
            workspaces: () => props.workspaces,
            self: () => props.self,
            timeText: () => props.timeText,
            handlers: {
                onInstalled: (result: UserPluginInstallResponseBody[]) => emit('installed', result),
                onUninstalled: (event: PluginInstallMetadata) => emit('uninstalled', event),
            },
        })

        return () => {
            const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value)
            const cls = (name: string) => `${prefixCls.value}-${name}`
            return (
                <div class={rootClass}>
                    <Spin spinning={install.value} class={cls('full-spin')}>
                        <div class={cls('switch')}>
                            <Segmented
                                value={section.value}
                                shape="round"
                                options={options.value}
                                onChange={(value) => {
                                    section.value = String(value)
                                }}
                            />
                        </div>
                        <Divider class={cls('divider')}/>
                        <div class={cls('body')}>
                            {active.value?.component ? h(active.value.component, active.value.props()) : null}
                        </div>
                    </Spin>
                </div>
            )
        }
    },
})

export default AgentHub
