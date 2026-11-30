import {defineComponent, type PropType} from 'vue'
import {
    AI_SERVER_PLUGIN_TARGET_TYPE,
    AiMcpPackageService,
    MCP_GROUP_CODE_PREFIX,
    type UserPluginInstallResult,
    type UserPluginMetadata,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../../conversation'
import PluginCard from '../card/PluginCard'
import type {PluginAfterScopeSlotCtx, PluginCardSlotCtx} from '../types'
import MarketTabs, {type MarketTabItem} from './MarketTabs'
import {useAgentHubPluginMarket} from './useAgentHubPluginMarket.ts'
import McpManualAuthRows from './mcp-manual-auth/McpManualAuthRows'
import type {Self} from '../../types.ts'

const McpMarket = defineComponent({
    name: 'LAgentHubMcpMarket',
    props: {
        installs: {type: Array as PropType<UserPluginInstallResult[]>, default: () => []},
        self: {type: Object as PropType<Self>, default: undefined},
        workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
        timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
    },
    emits: {
        installed: (_result: UserPluginInstallResult) => true,
        uninstalled: (_event: UserPluginMetadata) => true,
    },
    setup(props, {emit}) {
        const market = useAgentHubPluginMarket(new AiMcpPackageService(), MCP_GROUP_CODE_PREFIX)

        function tabItems(): MarketTabItem[] {
            return market.groups.value.map((group) => ({
                key: group.code,
                label: group.name,
                icon: group.metadata?.icon as string | undefined,
            }))
        }

        return () => (
            <MarketTabs
                items={tabItems()}
                activeKey={market.activeGroupCode.value}
                installing={market.install.value}
                loading={market.loading.value}
                targetType={AI_SERVER_PLUGIN_TARGET_TYPE.MCP}
                onUpdate:activeKey={(key: string) => market.onTabChange(key)}
                v-slots={{
                    default: () => (
                        <PluginCard
                            dataSource={market.dataSource.value}
                            installs={props.installs}
                            workspaces={props.workspaces}
                            self={props.self}
                            timeText={props.timeText}
                            targetType={AI_SERVER_PLUGIN_TARGET_TYPE.MCP}
                            onChangePage={(page: number, pageSize: number) =>
                                void market.loadData({number: page, size: pageSize})
                            }
                            onInstalled={(result: UserPluginInstallResult) => emit('installed', result)}
                            onUninstalled={(event: UserPluginMetadata) => emit('uninstalled', event)}
                            v-slots={{
                                title: ({record}: PluginCardSlotCtx) => record.name,
                                afterModalScope: ({form, record}: PluginAfterScopeSlotCtx) => {
                                    const packageId = record?.id
                                    const mcpRecord = packageId == null
                                        ? undefined
                                        : market.dataSource.value.elements?.find((item) => item.id === packageId)
                                    if (mcpRecord?.id == null || form == null) {
                                        return null
                                    }
                                    return <McpManualAuthRows form={form} record={mcpRecord}/>
                                },
                            }}
                        />
                    ),
                }}
            />
        )
    },
})

export default McpMarket
