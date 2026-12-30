import {computed, nextTick, onMounted, provide, ref, type SetupContext} from 'vue'
import type {ChatRole} from '@loncra/chat-core'
import {appendMessages} from '@loncra/chat-core'
import {
    EXECUTE_STATUS_TYPE,
    getEnumValue,
    type IdValueMetadata,
    ResourceServerService,
    type RestResult,
    SYSTEM_ENUM_TYPE,
    SYSTEM_MODULE_NAME,
} from '@loncra/client/commons'
import {
    AGENT_WORKSPACE_TYPE_VALUE,
    type AgentChatResponseBody,
    type AgentMessageEntity,
    type AgentStreamTransport,
    CHAT_BUBBLE_TYPE,
    type SourceOfTruthMetadata,
    type UserPluginInstallResponseBody
} from '@loncra/client/ai'
import {useLocale} from '../_util/useLocale'
import {useAgentHistory} from './history'
import {useAgentChatSessions} from './useAgentChatSessions'
import {getConversationRuns, useAgentStream} from './stream/useAgentStream'
import {AGENT_RESUME_CONTEXT_KEY} from './bubble/useAgentAssistantContent'
import {AGENT_CHAT_FILES_SIZE, AGENT_CHAT_PANE, DEFAULT_PLUGINS} from './constants.ts'
import {isWorkspaceConversation, workspaceSourceOfTruth} from './conversation/useAgentConversations'
import type {AgentChatSentPayload, AgentSenderExpose} from './sender'
import type {AgentConversationHost, AgentConversationRecord} from './conversation'
import type {AgentChatEmits, AgentSession, Self} from './types'
import type {WorkspaceFileEditorExpose} from './workspace-file-editor'
import type {BubbleListExpose} from '../bubble-list'
import type {AgentHubPluginComponent, AgentHubPluginOverride, CatalogExtrasCxt} from "./hub/types.ts";
import {PLUGIN_TYPE_FALLBACK_ICON} from "./hub/constants.ts";

function buildChatMessages(
    data: AgentChatResponseBody,
    blocks: unknown[],
    conversationId: string,
): { user: AgentMessageEntity; assistant: AgentMessageEntity } {
    const userMessage: AgentMessageEntity = {
        model: data.conversation.lastModel!,
        type: data.conversation.lastChatType!,
        id: data.userMessageId,
        content: blocks,
        status: EXECUTE_STATUS_TYPE.SUCCESS,
        role: CHAT_BUBBLE_TYPE.USER,
        conversationId,
    }
    const assistantMessage: AgentMessageEntity = {
        id: data.assistantMessageId,
        content: [],
        model: data.conversation.lastModel!,
        type: data.conversation.lastChatType!,
        status: EXECUTE_STATUS_TYPE.PROCESSING,
        role: CHAT_BUBBLE_TYPE.AI,
        conversationId,
        parentId: data.userMessageId,
    }
    return {user: userMessage, assistant: assistantMessage}
}

function workspaceIdOf(item: AgentConversationRecord): string | undefined {
    if (AGENT_WORKSPACE_TYPE_VALUE.includes(getEnumValue(item.type))) {
        return item.id == null ? undefined : String(item.id)
    }
    return item.parentId == null ? undefined : String(item.parentId)
}

function stableWorkspaceSource(
    workspace: AgentConversationRecord | undefined,
    cache: {value?: SourceOfTruthMetadata; key: string},
): SourceOfTruthMetadata | undefined {
    if (!workspace) {
        cache.value = undefined
        cache.key = ''
        return undefined
    }
    const next = workspaceSourceOfTruth(workspace)
    const key = `${workspace.id == null ? '' : String(workspace.id)}\0${String(next.channel)}\0${String(next.ownership)}`
    if (cache.value && cache.key === key) {
        return cache.value
    }
    cache.value = next
    cache.key = key
    return next
}

function mergePlugins(base: AgentHubPluginComponent[], overrides: AgentHubPluginOverride[], emit:SetupContext<AgentChatEmits>['emit']): AgentHubPluginComponent[] {
    const merged = base.map(item => {
        const override = overrides.find(o => o.kind === item.kind)
        return override ? {...item, ...override} : item
    })
    for (const override of overrides) {
        if (override.component == null || merged.some(item => item.kind === override.kind)) {
            continue
        }
        merged.push({
            kind: override.kind,
            label: override.label,
            icon: override.icon ?? PLUGIN_TYPE_FALLBACK_ICON,
            component: override.component
        })
    }
    return merged
}

export function useAgentChat(
    props: {
        plugins: AgentHubPluginOverride[]
        installs: UserPluginInstallResponseBody[]
        self: Self
        buildHeaders?: () => Record<string, string>
        transport?: AgentStreamTransport
        conversationHost?: Partial<AgentConversationHost>
        timeText?: (unix?: number) => string
    },
    emit:SetupContext<AgentChatEmits>['emit']
) {
    const chatLocale = useLocale('AgentChat')
    const senderRef = ref<AgentSenderExpose>()
    const bubbleListRef = ref<BubbleListExpose>()
    const workspaceFileRef = ref<WorkspaceFileEditorExpose>()
    const filesCollapsed = ref(true)
    const filesSize = ref<string | number>(AGENT_CHAT_FILES_SIZE.DEFAULT)
    const sideSize = ref<string | number>('20%')
    const mainSize = ref<string | number>('80%')
    const current = ref<AgentSession>()
    const install = ref<boolean>(false)
    const plugins = mergePlugins(DEFAULT_PLUGINS, props.plugins, emit).map(plugin => {
        if (!plugin.catalogExtras) {
            return plugin
        }
        const extras = plugin.catalogExtras
        return {
            ...plugin,
            catalogExtras: (ctx:CatalogExtrasCxt) => {
                ctx.emit = emit
                return extras(ctx)
            },
        }
    })

    provide(AGENT_RESUME_CONTEXT_KEY, () => {
        const session = current.value
        if (!session) {
            return undefined
        }
        return workspaceSourceOfTruth(session)
    })

    const history = useAgentHistory(current, {
        noMoreText: () => chatLocale.value.noMore,
        nowUnix: () => Math.floor(Date.now() / 1000),
        resolveRole: (row): ChatRole => {
            const role = getEnumValue(row.role)
            if (role === CHAT_BUBBLE_TYPE.AI) {
                return CHAT_BUBBLE_TYPE.AI
            }
            if (role === CHAT_BUBBLE_TYPE.SYSTEM) {
                return CHAT_BUBBLE_TYPE.SYSTEM
            }
            return CHAT_BUBBLE_TYPE.USER
        },
        scrollToBottom: () => {
            bubbleListRef.value?.scrollTo({top: 'bottom', behavior: 'smooth'})
        },
        jumpToMessage: (key) => {
            bubbleListRef.value?.jumpToMessage(key)
        },
    })

    const stream = useAgentStream({
        current,
        transport: props.transport,
        buildHeaders: () => props.buildHeaders?.() ?? {},
    })

    const sessions = useAgentChatSessions({
        current,
        history,
        beforeActive: async (item) => {
            await senderRef.value?.flush()
            const nextWorkspaceId = workspaceIdOf(item)
            const currentWorkspaceId = current.value
                ? workspaceIdOf(current.value)
                : undefined
            if (nextWorkspaceId && currentWorkspaceId && nextWorkspaceId !== currentWorkspaceId) {
                return await workspaceFileRef.value?.confirmDiscard() ?? true
            }
            return true
        },
        onActive: onSessionActive,
        conversationHost: props.conversationHost,
        timeText: props.timeText,
    })

    const filesSourceCache = {value: undefined as SourceOfTruthMetadata | undefined, key: ''}
    const filesSourceOfTruth = computed(() =>
        stableWorkspaceSource(sessions.target.value?.workspace, filesSourceCache),
    )

    function onSessionActive(session: AgentSession | undefined) {
        stream.disconnectIfRunning()
        if (!session) {
            return
        }
        for (const run of getConversationRuns(session)) {
            stream.connect(String(run.id), false)
        }
    }

    async function openReturned(payload: AgentChatSentPayload): Promise<void> {
        const node = sessions.placeConversation(payload.data.conversation)
        sessions.updateMenu(node)
        sessions.pane.value = AGENT_CHAT_PANE.CHAT
        current.value = node
        if (isWorkspaceConversation(getEnumValue(node.type))) {
            await history.switchConversation(current, undefined, true)
        }
        onSessionActive(current.value)
    }

    async function applyChatResult(payload: AgentChatSentPayload): Promise<void> {
        const {data, session, blocks} = payload
        if (String(data.conversation.id) !== String(session.id)) {
            await openReturned(payload)
            return
        }
        session.status = data.conversation.status
        session.lastModel = data.conversation.lastModel
        session.lastChatType = data.conversation.lastChatType
        const conversationId = String(session.id)
        const {user: userMessage, assistant: assistantMessage} = buildChatMessages(data, blocks, conversationId)
        appendMessages(userMessage, CHAT_BUBBLE_TYPE.USER, session.dataSource.elements, true)
        appendMessages(assistantMessage, CHAT_BUBBLE_TYPE.AI, session.dataSource.elements, true)
        await nextTick()
        bubbleListRef.value?.scrollTo({top: 'bottom', behavior: 'smooth'})
        onSessionActive(session)
    }

    function applySplitterSizes(sizes: number[], withFiles: boolean): void {
        if (sizes[0] != null) {
            sideSize.value = sizes[0]
        }
        if (!withFiles) {
            return
        }
        if (sizes[1] != null) {
            mainSize.value = sizes[1]
        }
        if (!filesCollapsed.value && sizes[2]) {
            filesSize.value = sizes[2]
        }
    }

    function applySplitterCollapse(collapsed: boolean[], sizes: number[], withFiles: boolean): void {
        if (!withFiles) {
            return
        }
        filesCollapsed.value = collapsed[2] === true
        applySplitterSizes(sizes, true)
    }

    onMounted(async () => {
        install.value = true
        void sessions.conversationApi.load()
        try {
            const result: RestResult<IdValueMetadata<string, string>[]> = await ResourceServerService.getServiceEnumerate(
                SYSTEM_MODULE_NAME.AI_SERVER,
                SYSTEM_ENUM_TYPE.PLUGIN_TYPE_ENUM,
            )
            const enumData = result.data || []
            for (const data of enumData) {
                const plugin = plugins.find(p => p.kind === data.id)
                if (!plugin) {
                    continue
                }
                plugin.label = data.value
            }
        } finally {
            install.value = false
        }
    })

    onMounted(() => {
        install.value = true
    })

    return {
        senderRef,
        bubbleListRef,
        workspaceFileRef,
        filesCollapsed,
        filesSize,
        filesSourceOfTruth,
        sideSize,
        mainSize,
        applySplitterSizes,
        applySplitterCollapse,
        ...sessions,
        applyChatResult,
        plugins,
        stream,
        install
    }
}
