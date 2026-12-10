import {computed, h, type Ref, type VNode} from 'vue'
import {Space, Tag} from 'antdv-next'
import useApp from 'antdv-next/dist/app/useApp'
import type {SlotConfigType} from '@antdv-next/x/dist/sender/interface'
import type {InstructionBlock} from '@loncra/chat-core'
import {
    AuthServerService,
    EXECUTE_STATUS_TYPE,
    getEnumName,
    getEnumValue,
    type IdValueMetadata,
    isEnumValue
} from '@loncra/client/commons'
import {
    AgentService,
    AI_SERVER_EXECUTION_CHANNEL,
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    type BasicPluginWorkspaceMetadata,
    type PluginPackageMetadata,
    type UserPluginInstallMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginInstallSource,
    type WorkspacePluginInstallEntity
} from '@loncra/client/ai'
import type {InstructionItem, InstructionMeasure, InstructionSenderHandle} from '@loncra/antdv-chat'
import {pluginTypeIcon} from '../hub/hubKinds'
import {PLUGIN_TRIGGER} from '../constants.ts'
import {groupInstalls, toCatalogItems} from './catalogKinds.ts'
import {getConversationRuns} from '../stream/useAgentStream'
import {createAgentDraftBinding} from '../draft/createAgentDraftBinding'
import {useLocale} from '../../_util/useLocale'
import type {DraftBinding, DraftSenderExpose} from '../../draft-sender'
import type {AgentChatTarget, Self} from '../types'
import type {AgentChatSentPayload} from './types.ts'
import {useAgentSenderOptions} from './useAgentSenderOptions'
import {runningSession, slashSelectedKeys,} from './senderKinds'
import type {RenderItem} from "antdv-next/dist/menu/menu";
import type {PluginOverride} from "../hub/types.ts";
import {executeStatusTag} from "@loncra/antdv-pro";
import {AUTH_SERVER_OWNERSHIP} from "@loncra/client";
import {ownershipIconOf} from "../hub/useOwnershipOptions.ts";

function blocksOf(slotConfig: SlotConfigType[]): unknown[] {
    const blocks: unknown[] = []
    for (const slot of slotConfig) {
        if (slot.type === 'custom' && slot.props?.slotKind === 'instruction' && slot.key) {
            const value = slot.props.defaultValue as { id?: string; value?: string } | undefined
            blocks.push({
                id: slot.key,
                value: {id: value?.id, value: value?.value},
                type: 'custom',
                prefix: slot.props.prefix,
                slotKind: 'instruction',
            })
            continue
        }
        blocks.push(slot)
    }
    return blocks
}

export function useAgentSender(options: {
    draftRef: Ref<DraftSenderExpose | undefined>
    self: () => Self
    target: () => AgentChatTarget
    plugins:() => PluginOverride[]
    installs: () => UserPluginInstallResponseBody[]
    onSent: (payload: AgentChatSentPayload) => void
    onCanceled: () => void
}) {
    const {draftRef} = options
    const {message} = useApp()
    const locale = useLocale('AgentChat')
    const optionState = useAgentSenderOptions({target: options.target})

    function instructionSlot(block: InstructionBlock): SlotConfigType {
        return {
            type: 'custom',
            key: block.id,
            props: {slotKind: 'instruction', defaultValue: block.value, prefix: block.prefix},
            customRender: (value: IdValueMetadata<string, string>, _onChange, _slotProps, item) => {
                const slotKey = 'key' in item && item.key ? item.key : ''
                const prefix = item.type === 'custom'
                    ? String((item.props as { prefix?: string } | undefined)?.prefix ?? '')
                    : ''
                const icon = pluginTypeIcon(prefix.replace('/', ''))
                return h(Tag, {key: slotKey, variant: 'outlined'}, {
                    icon: icon ? () => h(icon) : undefined,
                    default: () => value.value,
                })
            },
        }
    }

    const binding: DraftBinding<SlotConfigType[]> = createAgentDraftBinding({
        principal: () => options.self().systemName || undefined,
        targetId: () => {
            const target = options.target()
            if (!target) {
                return undefined
            }
            const id = target.conversation?.id ?? target.workspace.id
            return id == null ? undefined : String(id)
        },
        factories: {restoreInstructionSlot: instructionSlot},
    })

    const catalogItems = computed<InstructionItem[]>(() => {
        const target = options.target()
        return target ? toCatalogItems(options.installs(), target.workspace) : []
    })

    const running = computed(() => {
        const conversation = options.target()?.conversation
        return conversation ? conversation.loading || runningSession(conversation) : false
    })

    const instructionMap = computed(() => ({
        [PLUGIN_TRIGGER]: catalogItems.value.filter((item) => item.metadata?.trigger === PLUGIN_TRIGGER),
    }))

    function findCatalogItem(key: string | number): InstructionItem | undefined {
        const raw = String(key)
        const separator = raw.indexOf(':')
        if (separator < 0) {
            return undefined
        }
        const group = raw.slice(0, separator)
        const id = raw.slice(separator + 1)
        return catalogItems.value.find((item) => item.metadata?.group === group && item.id === id)
    }

    function insertCatalogItem(option: InstructionItem, measure?: InstructionMeasure): void {
        const sender = draftRef.value?.getSender()
        if (!sender) {
            return
        }
        const slotPrefix = String(option.metadata?.slotPrefix ?? measure?.prefix ?? '')
        if (!slotPrefix) {
            return
        }
        const block = instructionSlot({
            id: crypto.randomUUID(),
            type: 'custom',
            slotKind: 'instruction',
            value: {id: String(option.id ?? ''), value: option.value},
            prefix: slotPrefix,
        })
        if (measure) {
            sender.insert([block, {type: 'text', value: ' '}], 'cursor', measure.prefix + measure.keyword)
            return
        }
        sender.insert([block, {type: 'text', value: ' '}], 'cursor')
    }

    function createInstructionSlot(option: InstructionItem, measure: InstructionMeasure): object {
        return instructionSlot({
            id: crypto.randomUUID(),
            type: 'custom',
            slotKind: 'instruction',
            value: option as unknown as IdValueMetadata<string, string>,
            prefix: String(option.metadata?.slotPrefix ?? measure.prefix),
        })
    }

    function senderInsertInstruction(
        sender: InstructionSenderHandle,
        block: object,
        measure: InstructionMeasure,
    ): void {
        sender.insert([block, {type: 'text', value: ' '}], 'cursor', measure.prefix + measure.keyword)
    }

    function readLive(): SlotConfigType[] {
        return draftRef.value?.getSlotConfigValue() ?? []
    }

    function slotsOf(live: unknown): SlotConfigType[] {
        return live as SlotConfigType[]
    }

    function onRestore(): void {
    }

    async function onSubmit(_value: string, slotConfig?: SlotConfigType[]): Promise<void> {
        const target = options.target()
        if (!target || !slotConfig?.length) {
            return
        }
        const node = target.conversation ?? target.workspace
        const isLocal = node.metadata?.kind === AI_SERVER_EXECUTION_CHANNEL.CLIENT
        node.loading = true
        const blocks = blocksOf(slotConfig)
        try {
            const result = await AgentService.chat({
                channel: isLocal ? AI_SERVER_EXECUTION_CHANNEL.CLIENT : undefined,
                modelId: optionState.form.modelId,
                type: optionState.form.type,
                content: blocks,
                agentConversationId: String(target.conversation?.id ?? target.workspace.id),
                workspaceId: isLocal ? target.workspace.id : undefined,
            })
            if (!result.data?.conversation) {
                return
            }
            await draftRef.value?.clear()
            await draftRef.value?.clearStored()
            options.onSent({data: result.data, session: node, blocks})
        } catch (error) {
            message.error(error instanceof Error ? error.message : String(error))
        } finally {
            node.loading = false
        }
    }

    async function onCancel(): Promise<void> {
        const target = options.target()
        const node = target?.conversation ?? target?.workspace
        if (!node) {
            return
        }
        const channel = node.metadata?.kind === AI_SERVER_EXECUTION_CHANNEL.CLIENT
            ? AI_SERVER_EXECUTION_CHANNEL.CLIENT
            : undefined
        for (const run of getConversationRuns(node)) {
            await AgentService.interrupt(String(run.key), channel)
        }
        options.onCanceled()
    }

    function menuExtraRender(item: RenderItem) {
        const [group] = (item.key as string).split(":")
        const installs = options.installs().filter((install) => isEnumValue(install.install.type, group))
        const install = Array.from(groupInstalls(installs, options.target().workspace).values())
            .flat()
            .sort((a, b) => a.order - b.order)
            .at(0)
        if (!install) {
            return null
        }
        const plugin = options.plugins()
            .find((plugin) => isEnumValue(install.item.install.type, plugin.id))
        if (!plugin) {
            return null
        }
        const userPluginInstall = install.item.install
        if (isEnumValue(userPluginInstall.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED)) {
            const workspace = userPluginInstall as WorkspacePluginInstallEntity
            const find = workspace.workspaces
                ?.find((workspace) => workspace.id === options.target().workspace.id)
            if (!find) {
                return null
            }
            return createMenuExtraRender(
                {...userPluginInstall},
                {...find} as BasicPluginWorkspaceMetadata,
                {...install.item.pluginPackage},
                options.self(),
                plugin
            )
        } else if (isEnumValue(userPluginInstall.scope, AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL)) {
            return createMenuExtraRender(
                    {...userPluginInstall},
                    {...userPluginInstall} as UserPluginInstallMetadata,
                    {...install.item.pluginPackage},
                    options.self(),
                    plugin
                )
        }
        return null
    }

    function createMenuExtraRender(
        userInstall:UserPluginInstallMetadata,
        source:UserPluginInstallSource,
        pkg:PluginPackageMetadata,
        self:Self,
        plugin:PluginOverride
    ) {
        const ownership = getEnumValue(userInstall.ownership) as number
        const elements:VNode[] = []
        elements.push(
            executeStatusTag({
                    executeStatus: {
                        value:isEnumValue(ownership, AUTH_SERVER_OWNERSHIP.ENTERPRISE) ? EXECUTE_STATUS_TYPE.UNKNOWN : EXECUTE_STATUS_TYPE.SUCCESS,
                        name:''
                    },
                    exception:getEnumName(userInstall.ownership),
                },
                h(ownershipIconOf(ownership))
            )
        )

        if (plugin.catalogExtras) {

            const extras = plugin.catalogExtras({userInstall, source, pkg})
            if (isEnumValue(ownership, AUTH_SERVER_OWNERSHIP.ENTERPRISE) && !AuthServerService.isEnterpriseOwner(self)) {
                elements.push(extras)
            } else if (isEnumValue(ownership, AUTH_SERVER_OWNERSHIP.USER)) {
                elements.push(extras)
            }
        }


        return h('div', {onClick: (e: MouseEvent) => e.stopPropagation()}, [
            h(Space, {}, {default: () => elements}),
        ])
    }

    return {
        binding,
        readLive,
        slotsOf,
        onRestore,
        placeholder: computed(() => locale.value.placeholder),
        form: optionState.form,
        workspaceView: optionState.workspaceView,
        modelView: optionState.modelView,
        typeView: optionState.typeView,
        catalogItems,
        running,
        instructionMap,
        findCatalogItem,
        insertCatalogItem,
        createInstructionSlot,
        senderInsertInstruction,
        slashSelectedKeys,
        onSubmit,
        onCancel,
        menuExtraRender
    }
}
