import {computed, defineComponent, type PropType, type SlotsType, toRef} from 'vue'
import {Card, Empty, Flex, Pagination, Space, Tag, Typography} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames, ICON_SELECT_AVATAR_MODE_VALUE, IconSelect} from '@loncra/antdv'
import {type TotalPage} from '@loncra/client/commons'
import {
    type BasicPluginWorkspaceMetadata,
    type PluginInstallMetadata,
    type PluginInstallStatusMetadata,
    type PluginPackageMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody
} from '@loncra/client/ai'
import {useFallbackTimeText} from '../../../_util/useTimeText'
import PluginInstallModal from './plugin-install-modal/PluginInstallModal'
import PluginCardAction from './PluginCardAction'
import {usePluginInstallForm} from './usePluginInstallForm'
import useStyle, {AGENT_HUB_CARD_PREFIX} from './style'
import type {AgentConversationRecord} from '../../conversation'
import type {Self} from '../../types'
import type {PluginAfterScopeSlotCtx, PluginCardSlots, PluginWorkspaceExtraSlotCtx} from '../types'
import {isUpgradePending} from "../installGroupKinds.ts";

const PluginCard = defineComponent({
    name: 'LAgentHubPluginCard',
    props: {
        dataSource: {type: Object as PropType<TotalPage<PluginPackageMetadata>>, required: true},
        installs: {type: Array as PropType<UserPluginInstallResponseBody[]>, default: () => []},
        workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
        self: {type: Object as PropType<Self>, default: undefined},
        timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
        showActiveStatus:{type:Boolean, default:true},
        constructInstallFormData: {
            type: Function as PropType<(installForm: UserPluginRequestBody, record: PluginPackageMetadata) => void>,
            default: undefined
        },
        preSubmitForm:{
            type:Function as PropType<(installForm: UserPluginRequestBody, record: PluginPackageMetadata) => void>,
            default:undefined
        },
        pluginType:{type:String,required: true}
    },
    emits: {
        changePage: (_page: number, _pageSize: number) => true,
        installed: (_result: UserPluginInstallResponseBody[]) => true,
        uninstalled: (_event: PluginInstallMetadata) => true,
        updateWorkspaces: (_workspaces: BasicPluginWorkspaceMetadata[], _record: PluginPackageMetadata) => true,
    },
    slots: Object as SlotsType<PluginCardSlots>,
    setup(props, {emit, slots}) {
        //const locale = useLocale('AgentHub')
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-card', AGENT_HUB_CARD_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const cls = (name: string) => `${prefixCls.value}-${name}`
        const {
            modalCtx,
            onInstall,
            onManage,
            showAction,
            mergeWorkspaces,
        } = usePluginInstallForm({
            pluginType:props.pluginType,
            userInstalls: toRef(props, 'installs'),
            workspaces: toRef(props, 'workspaces'),
            constructInstallFormData: props.constructInstallFormData
        })

        function preSubmitForm(form:UserPluginRequestBody) {
            const record = props.dataSource.elements.find(s => s.id === form.packageId)
            if (!record) {
                return false
            }
            props.preSubmitForm?.(form, record)
        }

        function onUpdateWorkspaces(selected: BasicPluginWorkspaceMetadata[], packageId: number) {
            const record = props.dataSource.elements.find(s => s.id === packageId)
            if (!record) {
                return
            }
            emit("updateWorkspaces", selected, record)
        }

        function manageBadge(form:UserPluginRequestBody) {
            const userInstalls = props.installs.filter(s => s.pluginPackage?.id === form.packageId && s.install.ownership === form.ownership)
            const record = props.dataSource.elements.find(s => s.id === form.packageId)
            if (!record) {
                return false
            }
            return isUpgradePending(userInstalls, record)
        }

        function formActiveStatus(metadata: PluginInstallStatusMetadata, packageId:number) {
            const record = props.dataSource.elements.find(d => d.id === packageId)
            if (!record) {
                return null
            }
            return slots.formActiveStatus?.({metadata, record})
        }

        const fallbackTimeText = useFallbackTimeText()

        function renderAction(record: PluginPackageMetadata) {
            return (
                <PluginCardAction
                    record={record}
                    installs={props.installs}
                    self={props.self}
                    onInstall={(_record: PluginPackageMetadata, ownership?: number) => onInstall(_record, ownership)}
                    onManage={(_record: PluginPackageMetadata) => onManage(_record)}
                />
            )
        }

        function renderCard(record: PluginPackageMetadata) {
            return (
                <Card
                    key={record.id}
                    size="small"
                    classes={{body: cls('card-body')}}
                    v-slots={{
                        title: () => slots.title?.(record),
                        extra: () => renderAction(record),
                    }}
                >
                    <Flex gap="middle" vertical>
                        <Flex gap="middle">
                            <IconSelect
                                preview
                                value={record.icon || ICON_SELECT_AVATAR_MODE_VALUE.INPUT + record.name}
                            />
                            <Flex gap="small" vertical>
                                <Flex justify="space-between" align="center">
                                    <Space wrap>
                                        {(record.tags || []).map((tag) => <Tag key={tag}>{tag}</Tag>)}
                                    </Space>
                                    {record.creationTime
                                        ? (
                                            <Typography.Text type="secondary" class={cls('time')}>
                                                {(props.timeText ?? fallbackTimeText)(record.creationTime)}
                                            </Typography.Text>
                                        )
                                        : null}
                                </Flex>
                                <div class={cls('summary')}>{record.summary}</div>
                                {slots.after?.(record)}
                            </Flex>
                        </Flex>
                    </Flex>
                </Card>
            )
        }

        function renderCardList(elements: PluginPackageMetadata[]) {
            return (
                <Flex vertical class={cls('scroll')} gap="large">
                    {elements.map((record) => renderCard(record))}
                    <Pagination
                        size="small"
                        align="center"
                        current={props.dataSource.number}
                        hideOnSinglePage
                        pageSize={props.dataSource.size}
                        total={props.dataSource.totalCount}
                        onChange={(page: number, pageSize: number) => emit('changePage', page, pageSize)}
                    />
                </Flex>
            )
        }

        function renderEmpty() {
            return (
                <Flex class={cls('empty')} justify="center" align="center">
                    <Empty/>
                </Flex>
            )
        }

        return () => {
            const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value)
            const elements = props.dataSource.elements || []
            return (
                <div class={rootClass}>
                    {elements.length > 0 ? renderCardList(elements) : renderEmpty()}
                    {modalCtx.value.open ? <PluginInstallModal
                        open={modalCtx.value.open}
                        variant={modalCtx.value.variant}
                        forms={modalCtx.value.forms}
                        showAction={showAction}
                        showActiveStatus={props.showActiveStatus}
                        title={modalCtx.value.title}
                        preSubmitForm={(form) => preSubmitForm(form)}
                        workspaces={mergeWorkspaces.value}
                        manageBadge={manageBadge}
                        onUpdateWorkspaces={(selected: BasicPluginWorkspaceMetadata[], packageId: number) => onUpdateWorkspaces(selected, packageId)}
                        onUpdate:open={(open: boolean) => modalCtx.value.open = open}
                        onInstalled={(result: UserPluginInstallResponseBody[]) => emit('installed', result)}
                        onUninstalled={(result: PluginInstallMetadata) => emit('uninstalled', result)}
                        v-slots={{
                            afterFormScope: (ctx: PluginAfterScopeSlotCtx) => slots.afterModalScope?.(ctx),
                            formActiveStatus: (metadata: PluginInstallStatusMetadata, packageId:number) => formActiveStatus(metadata, packageId),
                            workspaceItemExtra: (ctx: PluginWorkspaceExtraSlotCtx) => slots.workspaceItemExtra?.(ctx),
                        }}
                    /> : null}
                </div>
            )
        }
    },
})

export default PluginCard
