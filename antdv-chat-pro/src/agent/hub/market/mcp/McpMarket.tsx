import {computed, defineComponent, type PropType, reactive} from 'vue'
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    AiMcpPackageService,
    type BasicPluginWorkspaceMetadata,
    MCP_GROUP_CODE_PREFIX,
    type McpPackageEntity,
    type PluginInstallMetadata,
    type PluginPackageMetadata,
    type UserMcpPluginInstallMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody,
    type WorkspacePluginInstallEntity,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../../../conversation'
import PluginCard from '../../card/PluginCard.tsx'
import type {PluginAfterScopeSlotCtx, PluginFormActiveStatusSlotCtx} from '../../types.ts'
import MarketTabs, {type MarketTabItem} from '../MarketTabs.tsx'
import {useAgentHubPluginMarket} from '../useAgentHubPluginMarket.ts'
import type {Self} from '../../../types.ts'
import {classNames, type KeyValueRowProp, KeyValueTable} from "@loncra/antdv";
import {useLocale} from "../../../../_util/useLocale.ts";
import {getEnumValue, type IdValueMetadata, isEnumValue} from "@loncra/client";
import {findUserInstall, isPluginInstallForm} from "../../installGroupKinds.ts";
import {executeStatusTag} from "@loncra/antdv-pro";
import {Space} from "antdv-next";
import {useConfig} from "antdv-next/config-provider/context";
import useStyle, {AGENT_HUB_MARKET_MCP_PREFIX} from './style'
import PopoverAuthConfigButton from "./McpPopoverAuthConfigButton.tsx";

const McpMarket = defineComponent({
    name: 'LAgentHubMcpMarket',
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
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-market-mcp', AGENT_HUB_MARKET_MCP_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const keyValueRowCache = new Map<Number, KeyValueRowProp[]>()
        const market = useAgentHubPluginMarket(
            new AiMcpPackageService(),
            MCP_GROUP_CODE_PREFIX,
        )

        function getCacheKeyValueRow(data:McpPackageEntity) {
            const id = data.id as number
            if (keyValueRowCache.has(id)) {
                return keyValueRowCache.get(id)
            }
            const config = data.metadata.authConfig
            if (!config) {
                return []
            }

            const values:KeyValueRowProp[] = (config.items || []).map(i => reactive<KeyValueRowProp>({
                id: i.key,
                key: i.key,
                value: '',
                keyProp:{readonly: true},
                valueProp:{
                    props: {
                        placeholder: i.placeholder
                    }
                },
                hiddeAction: true,
                editing: true,
            }))
            if (values.length <= 0) {
                return []
            }

            keyValueRowCache.set(id, values)
            return values
        }

        function tabItems(): MarketTabItem[] {
            return market.groups.value.map((group) => ({
                key: group.code,
                label: group.name,
                icon: group.metadata?.icon as string | undefined,
            }))
        }

        function workspaceKey(item: IdValueMetadata<string, unknown, unknown>): string {
            return `${item.id}:${getEnumValue(item.value)}`
        }

        function existingWorkspaceKeys(form: UserPluginRequestBody): Set<string> {
            const record = market.dataSource.value.elements.find((e) => e.id === form.packageId)
            if (!record) {
                return new Set()
            }
            const keys = findUserInstall(props.installs, record)
                .filter((row) => isEnumValue(row.install.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED))
                .filter((row) => getEnumValue(row.install.ownership) === getEnumValue(form.ownership))
                .flatMap((row) => (row.install as WorkspacePluginInstallEntity).workspaces ?? [])
                .map((item) => workspaceKey(item))
            return new Set(keys)
        }

        function hasNewWorkspace(form: UserPluginRequestBody): boolean {
            const existing = existingWorkspaceKeys(form)
            return (form.workspaces ?? []).some((item) => !existing.has(workspaceKey(item)))
        }

        function afterModalScope(ctx:PluginAfterScopeSlotCtx) {
            const {form} = ctx
            const record = market.dataSource.value.elements.find((e) => e.id === form.packageId)
            if (!record) {
                return null
            }
            const metadata = form.metadata as UserMcpPluginInstallMetadata
            if (!isEnumValue(form.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
                return renderConfigTable(metadata.config as KeyValueRowProp[])
            }
            if (!hasNewWorkspace(form)) {
                return null
            }
            return renderConfigTable(metadata.config as KeyValueRowProp[])
        }

        function renderWorkspaceAuthConfig(ctx:PluginFormActiveStatusSlotCtx) {
            const metadata = (ctx.metadata as BasicPluginWorkspaceMetadata).metadata as UserMcpPluginInstallMetadata
            //const rows = metadata.config as KeyValueRowProp[]
            return (
                <PopoverAuthConfigButton formModel={metadata} />
            )
            /*const hasError = ref(false)

            function onFieldsChange(_changed: {errors?: unknown[]}[], all: {errors?: unknown[]}[]) {
                hasError.value = all.some((field) => (field.errors?.length ?? 0) > 0)
            }

            return(
                <Popover
                    trigger="click"
                    classes={{content:`${prefixCls.value}-workspace-popover-content`}}
                    v-slots={{
                        content: () => (
                            <NoStyleItemContextProvider value={() => {}}>
                                <LForm model={ctx.metadata} colon={false} onFieldsChange={onFieldsChange}>
                                    {renderConfigTable(rows)}
                                </LForm>
                            </NoStyleItemContextProvider>
                        )
                    }}
                >
                    <Button
                        size="small"
                        danger={hasError.value}
                        v-slots={{icon: () => <SettingOutlined/>}}
                    >
                        {locale.value.manage}
                    </Button>
                </Popover>
            )*/
        }

        function renderActiveStatus(ctx: PluginFormActiveStatusSlotCtx) {

            return (
                <Space>
                    {!isPluginInstallForm(ctx.metadata) ? renderWorkspaceAuthConfig(ctx) : null}
                    {executeStatusTag({executeStatus:ctx.metadata.status, exception:ctx.metadata.exception})}
                </Space>
            )
        }

        function renderConfigTable(value:KeyValueRowProp[]) {

            return (
                <KeyValueTable
                    title={locale.value.auth}
                    formItemNamePrefix={['metadata', "config"]}
                    value={value}
                />
            )
        }

        function preSubmitForm(form: UserPluginRequestBody, record: PluginPackageMetadata) {
            if (!isEnumValue(form.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
                return
            }
            for (const w of form.workspaces) {
                if (!w.metadata) {
                    w.metadata = {}
                }
                const metadata = w.metadata as UserMcpPluginInstallMetadata
                if (!metadata.config) {
                    metadata.config = (form.metadata as UserMcpPluginInstallMetadata).config
                }
                if (!metadata.authMode) {
                    metadata.authMode = (record as McpPackageEntity).authMode
                }
            }
        }

        function constructInstallFormData(installForm: UserPluginRequestBody, record: PluginPackageMetadata) {
            const metadata = installForm.metadata as UserMcpPluginInstallMetadata
            setConfigValue(metadata, record)

            if (isEnumValue(installForm.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
                installForm.workspaces.forEach(w => setConfigValue(w.metadata as UserMcpPluginInstallMetadata, record))
            }
        }

        function setConfigValue(metadata: UserMcpPluginInstallMetadata, record: PluginPackageMetadata) {
            const value = getCacheKeyValueRow(record as McpPackageEntity)
            if (!value || value.length <= 0) {
                return
            }
            if (!metadata.config) {
                const mcpPackageEntity = record as McpPackageEntity
                metadata.authMode = mcpPackageEntity.authMode
                metadata.config = [...value]
            } else {
                metadata.config = value.map(r => {
                    const result = {...r}
                    const entry = metadata.config.find(s => s.id === r.id)
                    if (entry) {
                        result.value = entry.value
                    }
                    return result
                })
            }
        }

        return () => {
            const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value)
            return (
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
                                workspaces={props.workspaces}
                                self={props.self}
                                pluginType={props.id}
                                preSubmitForm={preSubmitForm}
                                constructInstallFormData={constructInstallFormData}
                                timeText={props.timeText}
                                onChangePage={(page: number, pageSize: number) => void market.loadData({number: page, size: pageSize})}
                                onInstalled={(result: UserPluginInstallResponseBody[]) => emit('installed', result)}
                                onUninstalled={(event: PluginInstallMetadata) => emit('uninstalled', event)}
                                v-slots={{
                                    title: (record: PluginPackageMetadata) => record.name,
                                    afterModalScope: (ctx: PluginAfterScopeSlotCtx) => afterModalScope(ctx),
                                    formActiveStatus:(ctx: PluginFormActiveStatusSlotCtx) => renderActiveStatus(ctx)
                                }}
                            />
                        ),
                    }}
                />
            )
        }
    },
})

export default McpMarket
