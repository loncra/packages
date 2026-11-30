import {defineComponent, type PropType} from 'vue'
import {Flex, FormItem} from 'antdv-next'
import {
    AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
    AI_SERVER_PLUGIN_TARGET_TYPE,
    AiSkillPackageService,
    SKILL_GROUP_CODE_PREFIX,
    type UserPluginInstallResult,
    type UserPluginMetadata,
    type UserPluginRequestBody,
} from '@loncra/client/ai'
import {VersionSelect} from '@loncra/antdv'
import {useLocale} from '../../../_util/useLocale'
import PluginCard from '../card/PluginCard'
import type {AgentConversationRecord} from '../../conversation'
import type {PluginAfterScopeSlotCtx, PluginCardSlotCtx, PluginWorkspaceExtraSlotCtx} from '../types'
import {ensureReleases, releaseOptionsOf} from './useSkillReleases'
import MarketTabs, {type MarketTabItem} from './MarketTabs'
import {useAgentHubPluginMarket} from './useAgentHubPluginMarket.ts'
import SkillReleaseChangeLogPanel from './skill-release-change-log/SkillReleaseChangeLogPanel'
import type {Self} from '../../types.ts'

const SkillMarket = defineComponent({
    name: 'LAgentHubSkillMarket',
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
        const locale = useLocale('AgentHub')
        const market = useAgentHubPluginMarket(new AiSkillPackageService(), SKILL_GROUP_CODE_PREFIX)

        function tabItems(): MarketTabItem[] {
            return market.groups.value.map((group) => ({
                key: group.code,
                label: group.name,
                icon: group.metadata?.icon as string | undefined,
            }))
        }

        function renderVersionFormItem(
            form: UserPluginRequestBody,
            packageId: number,
            submit: () => Promise<void>,
        ) {
            void ensureReleases(packageId)
            return (
                <FormItem
                    label={locale.value.version}
                    layout="horizontal"
                    labelAlign="left"
                    name={["metadata","releaseVersion"]}
                    labelCol={{flex: 'auto'}}
                    wrapperCol={{flex: 'auto'}}
                >
                    <Flex justify="flex-end">
                        <VersionSelect
                            value={form.metadata!.releaseVersion as string | undefined}
                            options={releaseOptionsOf(packageId)}
                            onUpdate:value={(version: string) => {
                                form.metadata!.releaseVersion = version
                            }}
                            onUpgrade={(latest: string) => {
                                form.metadata!.releaseVersion = latest
                                void submit()
                            }}
                        />
                    </Flex>
                </FormItem>
            )
        }

        function renderWorkspaceVersion(
            form: UserPluginRequestBody,
            packageId: number,
            workspace: AgentConversationRecord,
        ) {
            void ensureReleases(packageId)
            const entry = form.workspaces!.find((item) => item.id === String(workspace.id))
            return (
                <VersionSelect
                    value={entry?.metadata?.releaseVersion as string | undefined}
                    options={releaseOptionsOf(packageId)}
                    disabled={!entry}
                    onUpdate:value={(version: string) => {
                        if (entry != null) {
                            entry.metadata = {...entry.metadata, releaseVersion: version}
                        }
                    }}
                    onUpgrade={(latest: string) => {
                        if (entry != null) {
                            entry.metadata = {...entry.metadata, releaseVersion: latest}
                        }
                    }}
                />
            )
        }

        return () => (
            <MarketTabs
                items={tabItems()}
                activeKey={market.activeGroupCode.value}
                installing={market.install.value}
                loading={market.loading.value}
                targetType={AI_SERVER_PLUGIN_TARGET_TYPE.SKILL}
                onUpdate:activeKey={(key: string) => market.onTabChange(key)}
                v-slots={{
                    default: () => (
                        <PluginCard
                            dataSource={market.dataSource.value}
                            installs={props.installs}
                            self={props.self}
                            workspaces={props.workspaces}
                            timeText={props.timeText}
                            targetType={AI_SERVER_PLUGIN_TARGET_TYPE.SKILL}
                            onChangePage={(page: number, pageSize: number) => {
                                void market.loadData({number: page, size: pageSize})
                            }}
                            onInstalled={(result: UserPluginInstallResult) => emit('installed', result)}
                            onUninstalled={(event: UserPluginMetadata) => emit('uninstalled', event)}
                            v-slots={{
                                title: ({record}: PluginCardSlotCtx) => record.name,
                                after: ({record}: PluginCardSlotCtx) => <SkillReleaseChangeLogPanel record={record} timeText={props.timeText}/>,
                                afterModalScope: ({form, record, submit}: PluginAfterScopeSlotCtx) => {
                                    if (record == null || record.id == null || form == null) {
                                        return null
                                    }
                                    const allScope = form.workspaceScope === AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL
                                    return (
                                        <>
                                            {allScope ? renderVersionFormItem(form, record.id, submit) : null}
                                            <SkillReleaseChangeLogPanel record={record} timeText={props.timeText}/>
                                        </>
                                    )
                                },
                                workspaceItemExtra: ({workspace, record, form}: PluginWorkspaceExtraSlotCtx) => {
                                    const packageId = record?.id
                                    if (packageId == null || form == null) {
                                        return null
                                    }
                                    return renderWorkspaceVersion(form, packageId, workspace)
                                },
                            }}
                        />
                    ),
                }}
            />
        )
    }
})

export default SkillMarket
