import {computed, defineComponent, type PropType, ref} from 'vue'
import {Tag} from 'antdv-next'
import {getEnumValue, type IdValueMetadata, type TotalPage,} from '@loncra/client/commons'
import {
    type McpPackageEntity,
    type PluginInstallGroup,
    type SkillPackageEntity,
    type UserPluginInstallResult,
    type UserPluginMetadata,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../../conversation'
import PluginCard from '../card/PluginCard'
import {
    groupInstallsByPackageId,
    INSTALL_SCOPE_TAG_META,
    installScopeTagTypeOf,
} from '../installGroupKinds'
import MarketTabs from './MarketTabs'
import type {Self} from '../../types.ts'

function toPage<T>(elements: T[]): TotalPage<T> {
    return {
        elements,
        number: 1,
        size: elements.length || 10,
        totalCount: elements.length,
        totalPages: 1,
        first: true,
        last: true,
        metadata: {},
    }
}

const InstalledPlugins = defineComponent({
    name: 'LAgentHubInstalledPlugins',
    props: {
        installs: {type: Array as PropType<UserPluginInstallResult[]>, default: () => []},
        self: {type: Object as PropType<Self>, default: undefined},
        workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
        pluginTypes: {type: Array as PropType<IdValueMetadata<string, string>[]>, default: () => []}
    },
    emits: {
        installed: (_result: UserPluginInstallResult) => true,
        uninstalled: (_event: UserPluginMetadata) => true,
    },
    setup(props, {emit}) {
        const activeKey = ref<string>()
        if (props.pluginTypes.length > 0) {
            activeKey.value = props.pluginTypes.at(0)?.id
        }

        const installGroups = computed(() =>
            activeKey.value
                ? groupInstallsByPackageId(props.installs, activeKey.value)
                : new Map<number, PluginInstallGroup>(),
        )

        function packagesOf(targetType: string | undefined) {
            if (!targetType) {
                return []
            }
            const packages = new Map<number, NonNullable<UserPluginInstallResult['pluginPackage']>>()
            for (const item of props.installs) {
                if (getEnumValue(item.targetType) !== targetType || item.pluginPackage?.id == null) {
                    continue
                }
                packages.set(item.pluginPackage.id, item.pluginPackage)
            }
            return [...packages.values()]
        }

        const dataSource = computed(() => toPage(packagesOf(activeKey.value) as SkillPackageEntity[]))

        function renderCardTitle(record: McpPackageEntity) {
            const group = record.id == null ? undefined : installGroups.value.get(record.id)
            const meta = INSTALL_SCOPE_TAG_META[installScopeTagTypeOf(group)]
            return <Tag color={meta.color} icon={<meta.icon/>}>{record.name}</Tag>
        }

        return () => (
            <MarketTabs
                items={props.pluginTypes.map((item) => ({key: String(item.id), label: item.value}))}
                activeKey={activeKey.value}
                onUpdate:activeKey={(key: string) => activeKey.value = key}
                v-slots={{
                    default: () => activeKey.value
                        ? (
                            <PluginCard
                                dataSource={dataSource.value}
                                installs={props.installs}
                                self={props.self}
                                workspaces={props.workspaces}
                                targetType={activeKey.value}
                                onInstalled={(result: UserPluginInstallResult) => emit('installed', result)}
                                onUninstalled={(event: UserPluginMetadata) => emit('uninstalled', event)}
                                v-slots={{
                                    title: ({record}: { record: McpPackageEntity }) => renderCardTitle(record),
                                }}
                            />
                        )
                        : null,
                }}
            />
        )
    },
})

export default InstalledPlugins
