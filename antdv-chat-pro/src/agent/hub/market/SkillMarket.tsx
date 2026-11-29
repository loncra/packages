import {computed, defineComponent, type PropType} from 'vue'
import {Flex, FormItem, Spin, Tabs} from 'antdv-next'
import {StarOutlined} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {
    AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
    AI_SERVER_PLUGIN_TARGET_TYPE,
    AiSkillPackageService,
    type PluginInstallGroup,
    SKILL_GROUP_CODE_PREFIX,
    type SkillPackageEntity,
    type UserPluginInstallResult,
    type UserPluginMetadata,
    type UserPluginRequestBody,
} from '@loncra/client/ai'
import {useIconFontRender, VersionSelect} from '@loncra/antdv'
import {useLocale} from '../../../_util/useLocale'
import PluginCard from '../card/PluginCard'
import type {AgentConversationRecord} from '../../conversation'
import {ensureReleases, releaseOptionsOf} from './useReleases'
import useStyle, {AGENT_HUB_MARKET_PREFIX} from './style'
import {useAgentHubPluginMarket} from './useAgentHubPluginMarket.ts'
import {useSkillChangelog} from './useSkillChangelog.tsx'
import type {Self} from '../../types.ts'

type HubModalScopeCtx = {
    record: unknown
    form?: UserPluginRequestBody
    group?: PluginInstallGroup
    submit?: () => Promise<void>
}

type HubWorkspaceExtraCtx = {
    workspace: AgentConversationRecord
    record: unknown
    form?: UserPluginRequestBody
    group?: PluginInstallGroup
}

const SkillMarket = defineComponent({
    name: 'LAgentHubSkillMarket',
    props: {
        installs: {type: Array as PropType<UserPluginInstallResult[]>, default: () => []},
        self: {type: Object as PropType<Self>, default: undefined},
        workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
    },
    emits: {
        installed: (_result: UserPluginInstallResult) => true,
        uninstalled: (_event: UserPluginMetadata) => true,
    },
    setup(props, {emit}) {
        const locale = useLocale('AgentHub')
        const config = useConfig()
        const iconFontRender = useIconFontRender()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-market', AGENT_HUB_MARKET_PREFIX))
        useStyle(prefixCls)
        const market = useAgentHubPluginMarket(new AiSkillPackageService(), SKILL_GROUP_CODE_PREFIX)
        const {renderReleaseChangeLog} = useSkillChangelog()

        function renderVersionFormItem(
            form: NonNullable<HubModalScopeCtx['form']>,
            record: SkillPackageEntity,
            submit: () => Promise<void>,
        ) {
            if (record.id == null) {
                return null
            }
            void ensureReleases(record.id)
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
                            options={releaseOptionsOf(record.id)}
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
            form: NonNullable<HubWorkspaceExtraCtx['form']>,
            record: SkillPackageEntity,
            workspace: AgentConversationRecord,
        ) {
            if (record.id == null) {
                return null
            }
            void ensureReleases(record.id)
            const entry = form.workspaces!.find((item) => item.id === String(workspace.id))
            return (
                <VersionSelect
                    value={entry?.metadata?.releaseVersion as string | undefined}
                    options={releaseOptionsOf(record.id)}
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
            <Spin spinning={market.install.value} class={`${prefixCls.value}-full-spin`}>
                <Tabs
                    class={`${prefixCls.value}-tabs`}
                    tabPlacement="start"
                    classes={{
                        body: `${prefixCls.value}-tabs-body`,
                        content: `${prefixCls.value}-tabs-content`,
                    }}
                    items={market.groups.value.map((group) => ({
                        label: group.name,
                        key: group.code,
                        metadata: group.metadata,
                    }))}
                    onChange={(key) => market.onTabChange(String(key))}
                    v-slots={{
                        labelRender: ({item}: { item: { label?: string; metadata?: { icon?: string } } }) => (
                            <Flex gap="small">
                                {item.metadata?.icon ? iconFontRender(item.metadata.icon) : <StarOutlined/>}
                                <span>{item.label}</span>
                            </Flex>
                        ),
                        contentRender: () => (
                            <Spin spinning={market.loading.value} class={`${prefixCls.value}-full-spin`}>
                                <PluginCard
                                    dataSource={market.dataSource.value}
                                    installs={props.installs}
                                    self={props.self}
                                    workspaces={props.workspaces}
                                    targetType={AI_SERVER_PLUGIN_TARGET_TYPE.SKILL}
                                    onChangePage={(page: number, pageSize: number) => {
                                        void market.loadData({number: page, size: pageSize})
                                    }}
                                    onInstalled={(result: UserPluginInstallResult) => emit('installed', result)}
                                    onUninstalled={(event: UserPluginMetadata) => emit('uninstalled', event)}
                                    v-slots={{
                                        title: ({record}: { record: SkillPackageEntity }) => record.name,
                                        after: ({record}: { record: SkillPackageEntity }) => renderReleaseChangeLog(record),
                                        afterModalScope: ({form, record, submit}: HubModalScopeCtx) => {
                                            const skillRecord = record as SkillPackageEntity | undefined
                                            if (skillRecord?.id == null || form == null) {
                                                return null
                                            }
                                            const allScope = form.workspaceScope === AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL
                                            return (
                                                <>
                                                    {allScope
                                                        ? renderVersionFormItem(
                                                            form,
                                                            skillRecord,
                                                            submit ?? (() => Promise.resolve()),
                                                        )
                                                        : null}
                                                    {renderReleaseChangeLog(skillRecord)}
                                                </>
                                            )
                                        },
                                        workspaceItemExtra: ({workspace, record, form}: HubWorkspaceExtraCtx) => {
                                            const skillRecord = record as SkillPackageEntity | undefined
                                            if (skillRecord?.id == null || form == null) {
                                                return null
                                            }
                                            return renderWorkspaceVersion(form, skillRecord, workspace)
                                        },
                                    }}
                                />
                            </Spin>
                        ),
                    }}
                />
            </Spin>
        )
    }
})

export default SkillMarket
