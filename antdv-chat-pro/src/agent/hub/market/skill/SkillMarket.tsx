import {defineComponent, type PropType} from 'vue'
import {Flex, FormItem} from 'antdv-next'
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    AiSkillPackageService,
    type PluginInstallMetadata,
    type PluginPackageMetadata,
    SKILL_GROUP_CODE_PREFIX,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody,
    type UserUpdatePolicyPluginInstallMetadata,
} from '@loncra/client/ai'
import {useLocale} from '../../../../_util/useLocale.ts'
import PluginCard from '../../card/PluginCard.tsx'
import type {AgentConversationRecord} from '../../../conversation'
import type {PluginAfterScopeSlotCtx, PluginWorkspaceExtraSlotCtx} from '../../types.ts'
import {ensureReleases} from '../useSkillReleases.ts'
import MarketTabs, {type MarketTabItem} from '../MarketTabs.tsx'
import {useAgentHubPluginMarket} from '../useAgentHubPluginMarket.ts'
import SkillReleaseChangeLogPanel from './change-log/SkillReleaseChangeLogPanel.tsx'
import type {Self} from '../../../types.ts'
import {isEnumValue} from "@loncra/client";
import SkillVersionSelect from "./SkillVersionSelect.tsx";

const SkillMarket = defineComponent({
    name: 'LAgentHubSkillMarket',
    props: {
        installs: {type: Array as PropType<UserPluginInstallResponseBody[]>, default: () => []},
        self: {type: Object as PropType<Self>, default: undefined},
        workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
        timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
        id:{type:String, required:true}
    },
    emits: {
        installed: (_result: UserPluginInstallResponseBody[]) => true,
        uninstalled: (_event: PluginInstallMetadata) => true,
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
            form: UserPluginRequestBody
        ) {
            const metadata = form.metadata as UserUpdatePolicyPluginInstallMetadata
            if (!metadata?.releaseVersion) {
                const record = market.dataSource
                    .value
                    .elements
                    .find((item) => item.id === form.packageId)
                if (!record) {
                    return null
                }
                metadata.releaseVersion = record.latestVersion
            }
            return (
                <FormItem
                    label={locale.value.version}
                    layout="horizontal"
                    labelAlign="left"
                    name={["metadata", "releaseVersion"]}
                    labelCol={{flex: 'auto'}}
                    wrapperCol={{flex: 'auto'}}
                >
                    <Flex justify="flex-end">
                        <SkillVersionSelect
                            metadata={metadata}
                            skillId={form.packageId}
                            onChange={(version: string) => metadata!.releaseVersion = version}
                            onUpgrade={(latest: string) => metadata!.releaseVersion = latest}
                        />
                    </Flex>
                </FormItem>
            )
        }

        function renderWorkspaceVersion(
            ctx: PluginWorkspaceExtraSlotCtx
        ) {
            void ensureReleases(ctx.form.packageId)
            const entry = ctx.form
                .workspaces!
                .find((item) => item.id === String(ctx.workspace.id))
            if (entry && !(entry?.metadata as UserUpdatePolicyPluginInstallMetadata)?.releaseVersion) {
                const record = market.dataSource
                    .value
                    .elements
                    .find((item) => item.id === ctx.form.packageId)
                if (!record) {
                    return null
                }
                entry.metadata = {releaseVersion : record.latestVersion}
            }
            return (
                <SkillVersionSelect
                    metadata={entry?.metadata as UserUpdatePolicyPluginInstallMetadata}
                    skillId={ctx.form.packageId}
                    onChange={(version: string) => {
                        if (!entry) {
                            return
                        }
                        entry.metadata = {...entry.metadata, releaseVersion: version}
                    }}
                    onUpgrade={(latest: string) => {
                        if (!entry) {
                            return
                        }
                        entry.metadata = {...entry.metadata, releaseVersion: latest}
                    }}
                />
                /*<VersionSelect
                    value={(entry?.metadata as UserUpdatePolicyPluginInstallMetadata)?.releaseVersion}
                    options={releaseOptionsOf(ctx.form.packageId)}
                    disabled={!entry}
                    onUpdate:value={(version: string) => {
                        if (!entry) {
                            return
                        }
                        entry.metadata = {...entry.metadata, releaseVersion: version}
                    }}
                    onUpgrade={(latest: string) => {
                        if (!entry) {
                            return
                        }
                        entry.metadata = {...entry.metadata, releaseVersion: latest}
                    }}
                />*/
            )
        }

        return () => (
            <MarketTabs
                items={tabItems()}
                activeKey={market.activeGroupCode.value}
                installing={market.install.value}
                loading={market.loading.value}
                onUpdate:activeKey={(key: string) => market.onTabChange(key)}
                v-slots={{
                    default: () => (
                        <PluginCard
                            dataSource={market.dataSource.value}
                            installs={props.installs}
                            self={props.self}
                            showActiveStatus={false}
                            workspaces={props.workspaces}
                            timeText={props.timeText}
                            pluginType={props.id}
                            onChangePage={(page: number, pageSize: number) => void market.loadData({number: page, size: pageSize})}
                            onInstalled={(result: UserPluginInstallResponseBody[]) => emit('installed', result)}
                            onUninstalled={(event: PluginInstallMetadata) => emit('uninstalled', event)}
                            v-slots={{
                                title: (record: PluginPackageMetadata) => record.name,
                                after: (record: PluginPackageMetadata) => <SkillReleaseChangeLogPanel record={record} timeText={props.timeText}/>,
                                afterModalScope: ({form}: PluginAfterScopeSlotCtx) => {
                                    const record = market.dataSource
                                        .value
                                        .elements
                                        ?.find((item) => item.id === form.packageId)
                                    if (!record) {
                                        return null
                                    }
                                    return (
                                        <>
                                            {isEnumValue(form.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL) ? renderVersionFormItem(form) : null}
                                            <SkillReleaseChangeLogPanel record={record} timeText={props.timeText}/>
                                        </>
                                    )
                                },
                                workspaceItemExtra: (ctx: PluginWorkspaceExtraSlotCtx) => {
                                    return renderWorkspaceVersion(ctx)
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
