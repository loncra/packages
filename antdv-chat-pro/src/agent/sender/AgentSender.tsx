import {computed, defineComponent, h, type PropType, ref, type SlotsType, type VNode} from 'vue'
import type {MenuInfo} from 'antdv-next'
import {Button, Dropdown, Menu, Tag} from 'antdv-next'
import {ApiOutlined, PlusOutlined} from '@antdv-next/icons'
import {SenderHeader} from '@antdv-next/x'
import type {SlotConfigType} from '@antdv-next/x/dist/sender/interface'
import {classNames, useIconFontRender} from '@loncra/antdv'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import DraftSender, {type DraftSenderExpose} from '../../draft-sender'
import type {InstructionItem} from '@loncra/antdv-chat'
import type {UserPluginInstallResponseBody} from '@loncra/client/ai'
import type {AgentChatTarget, Self} from '../types'
import type {AgentChatSentPayload, AgentSenderChoice, AgentSenderSlots} from './types.ts'
import {chatTypeIcon, toCatalogMenuItems} from './agentMenus'
import {PLUGIN_TRIGGER} from '../constants.ts'
import {useAgentSender} from './useAgentSender'
import useStyle from './style'
import type {RenderItem} from "antdv-next/dist/menu/menu";
import type {AgentHubPluginOverride} from "../hub/types.ts";
import {filterInstruction, isCatalogItemDisabled} from "./senderKinds.ts";

const AgentSender = defineComponent({
    name: 'LAgentSender',
    inheritAttrs: false,
    props: {
        plugins: {type: Array as PropType<AgentHubPluginOverride[]>, default: () => []},
        self: {type: Object as PropType<Self>, required: true},
        target: {type: Object as PropType<AgentChatTarget>, required: true},
        installs: {type: Array as PropType<UserPluginInstallResponseBody[]>, default: () => []},
        prefixCls: String,
        rootClass: String,
    },
    emits: {
        pasteFile: (_fileList: FileList) => true,
        change: (_value: string, _event?: Event, _slotConfig?: SlotConfigType[]) => true,
        sent: (_payload: AgentChatSentPayload) => true,
        canceled: () => true,
    },
    slots: Object as SlotsType<AgentSenderSlots>,
    setup(props, {attrs, slots, emit, expose}) {
        const draftRef = ref<DraftSenderExpose>()
        const config = useConfig()
        const iconFontRender = useIconFontRender()
        const prefixCls = computed(() =>
            config.value.getPrefixCls('agent-sender', props.prefixCls ?? 'loncra-agent-sender'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)

        const sender = useAgentSender({
            draftRef,
            self: () => props.self,
            target: () => props.target,
            installs: () => props.installs,
            plugins: () => props.plugins,
            onSent: (payload) => emit('sent', payload),
            onCanceled: () => emit('canceled'),
        })

        expose({
            flush: () => draftRef.value?.flush() ?? Promise.resolve(),
            clearStored: () => draftRef.value?.clearStored() ?? Promise.resolve(),
            clear: () => draftRef.value?.clear(),
            getSlotConfigValue: () => draftRef.value?.getSlotConfigValue() ?? [],
            getSender: () => draftRef.value?.getSender(),
        })

        function renderChoice(
            choice: AgentSenderChoice | undefined,
            onClick: (key: string | number) => void,
            button: (choice: AgentSenderChoice) => VNode,
        ) {
            if (!choice) {
                return null
            }
            return (
                <Dropdown
                    menu={{
                        selectable: true,
                        items: choice.items,
                        selectedKeys: choice.selectedKeys
                    }}
                    onMenuClick={(info: MenuInfo) => onClick(info.key)}
                >
                    {button(choice)}
                </Dropdown>
            )
        }

        return () => {
            const catalogClass = classNames(
                prefixCls.value,
                hashId.value,
                cssVarCls.value,
                props.rootClass,
                `${prefixCls.value}-catalog`,
            )
            const plusDisabled = sender.catalogItems.value.length === 0 || sender.running.value
            const workspace = sender.workspaceView.value
            return (
                <DraftSender
                    {...attrs}
                    ref={draftRef}
                    binding={sender.binding}
                    readLive={sender.readLive}
                    slotsOf={sender.slotsOf}
                    onRestore={sender.onRestore}
                    placeholder={sender.placeholder.value}
                    instructionMap={sender.instructionMap.value}
                    onFilterDataSource={filterInstruction}
                    senderInsertInstruction={sender.senderInsertInstruction}
                    createInstructionSlot={sender.createInstructionSlot}
                    onPasteFile={(fileList: FileList) => emit('pasteFile', fileList)}
                    onSubmit={(value: string, slotConfig?: SlotConfigType[]) => sender.onSubmit(value, slotConfig)}
                    onChange={(value: string, event?: Event, slotConfig?: SlotConfigType[]) =>
                        emit('change', value, event, slotConfig)
                    }
                    onCancel={() => sender.onCancel()}
                    v-slots={{
                        header: workspace
                            ? () => (
                                <SenderHeader title=" " closable={false} open>
                                    {{
                                        title: () => (
                                            <Tag
                                                color={workspace.color}
                                                variant={workspace.variant}
                                                v-slots={workspace.icon ? {icon: workspace.icon} : undefined}
                                            >
                                                {workspace.title}
                                            </Tag>
                                        ),
                                    }}
                                </SenderHeader>
                            )
                            : slots.header,
                        instructionListRender: (slotProps: {
                            items: InstructionItem[]
                            prefix: string
                            activeIndex: number
                            pick: (item: InstructionItem) => void
                        }) => {
                            if (slotProps.prefix !== PLUGIN_TRIGGER) {
                                return slots.instructionListRender?.(slotProps)
                            }
                            return (
                                <Menu
                                    class={catalogClass}
                                    items={toCatalogMenuItems(slotProps.items, props.plugins)}
                                    selectable={false}
                                    selectedKeys={sender.slashSelectedKeys(slotProps.items, slotProps.activeIndex)}
                                    onClick={(info: MenuInfo) => {
                                        const option = sender.findCatalogItem(info.key)
                                        if (!option || isCatalogItemDisabled(option)) {
                                            return
                                        }
                                        slotProps.pick(option)
                                    }}
                                    v-slots={{
                                        extraRender: (item:RenderItem) => sender.menuExtraRender(item),
                                    }}
                                />
                            )
                        },
                        defaultButton: ({components,}: {
                            components: {
                                ClearButton: new () => { $props: { disabled?: boolean; onClick?: () => void } }
                                LoadingButton: new () => { $props: { disabled?: boolean; type?: string } }
                                SendButton: new () => { $props: { disabled?: boolean; type?: string } }
                            }
                        }) => [
                            sender.running.value
                                ? h(components.ClearButton, {
                                    disabled: false,
                                    onClick: () => draftRef.value?.clear(),
                                })
                                : null,
                            h(sender.running.value ? components.LoadingButton : components.SendButton, {
                                disabled: false,
                                type: 'primary',
                            }),
                        ],
                        leftExtra: () => [
                            <Dropdown
                                menu={{
                                    items: toCatalogMenuItems(sender.catalogItems.value, props.plugins),
                                    extraRender: (item:RenderItem) => sender.menuExtraRender(item),
                                }}
                                trigger={['click']}
                                disabled={plusDisabled}
                                placement="topLeft"
                                onMenuClick={(info: MenuInfo) => {
                                    const option = sender.findCatalogItem(info.key)
                                    if (!option || isCatalogItemDisabled(option)) {
                                        return
                                    }
                                    sender.insertCatalogItem(option)
                                }}
                            >
                                <Button
                                    shape="circle"
                                    size="small"
                                    disabled={plusDisabled}
                                    v-slots={{icon: () => <PlusOutlined/>}}
                                />
                            </Dropdown>,
                            renderChoice(sender.modelView.value, (key) => {
                                sender.form.modelId = Number(key)
                            }, (choice) => (
                                <Button
                                    color="primary"
                                    variant="outlined"
                                    size="small"
                                    v-slots={{
                                        icon: () => choice.icon ? iconFontRender(choice.icon) : <ApiOutlined/>,
                                    }}
                                >
                                    {choice.label}
                                </Button>
                            )),
                            renderChoice(sender.typeView.value, (key) => {
                                sender.form.type = Number(key)
                            }, (choice) => (
                                <Button
                                    color={choice.color as 'default'}
                                    variant="dashed"
                                    type="text"
                                    size="small"
                                    v-slots={{
                                        icon: () => {
                                            const TypeIcon = chatTypeIcon(choice.selectedKeys[0])
                                            return <TypeIcon/>
                                        },
                                    }}
                                >
                                    {choice.label}
                                </Button>
                            )),
                            slots.leftExtra?.(),
                        ],
                        rightExtra: slots.rightExtra ? () => slots.rightExtra?.() : undefined,
                        instructionItemRender: slots.instructionItemRender,
                    }}
                />
            )
        }
    },
})

export default AgentSender
