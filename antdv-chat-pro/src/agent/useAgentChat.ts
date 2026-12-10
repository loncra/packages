import {h, nextTick, onMounted, provide, ref, type SetupContext} from 'vue'
import type {ChatRole} from '@loncra/chat-core'
import {appendMessages} from '@loncra/chat-core'
import {
    getEnumValue,
    type IdValueMetadata,
    ResourceServerService,
    type RestResult,
    SYSTEM_ENUM_TYPE,
    SYSTEM_MODULE_NAME
} from '@loncra/client/commons'
import {
    type AgentChatResponseBody,
    type AgentMessageEntity,
    type AgentStreamTransport,
    AI_SERVER_AGENT_CHAT_STATUS,
    AI_SERVER_EXECUTION_CHANNEL,
    AI_SERVER_PLUGIN_TYPE,
    CHAT_BUBBLE_TYPE,
    type UserPluginInstallResponseBody
} from '@loncra/client/ai'
import {useLocale} from '../_util/useLocale'
import {useAgentHistory} from './history'
import {useAgentChatSessions} from './useAgentChatSessions'
import {getConversationRuns, useAgentStream} from './stream/useAgentStream'
import {AGENT_RESUME_CONTEXT_KEY} from './bubble/useAgentAssistantContent'
import {AGENT_CHAT_PANE} from './constants.ts'
import {isWorkspaceConversation} from './conversation/useAgentConversations'
import type {AgentChatSentPayload} from './sender/types.ts'
import type {AgentConversationHost} from './conversation'
import type {AgentChatEmits, AgentSession, Self} from './types'
import type {AgentSenderExpose} from './sender'
import type {BubbleListExpose} from '../bubble-list'
import type {CatalogExtrasCxt, PluginComponent, PluginOverride} from "./hub/types.ts";
import {PLUGIN_TYPE_FALLBACK_ICON, PLUGIN_TYPE_ICONS} from "./hub/constants.ts";
import McpMarket from "./hub/market/mcp/McpMarket.tsx";
import SkillMarket from "./hub/market/skill/SkillMarket.tsx";
import SkillCatalogExtras from "./hub/market/skill/SkillCatalogExtras.tsx";
import McpCatalogExtras from "./hub/market/mcp/McpCatalogExtras.tsx";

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
        status: AI_SERVER_AGENT_CHAT_STATUS.READY,
        role: CHAT_BUBBLE_TYPE.USER,
        agentConversationId: conversationId,
    }
    const assistantMessage: AgentMessageEntity = {
        id: data.assistantMessageId,
        content: [],
        model: data.conversation.lastModel!,
        type: data.conversation.lastChatType!,
        status: AI_SERVER_AGENT_CHAT_STATUS.READY,
        role: CHAT_BUBBLE_TYPE.AI,
        agentConversationId: conversationId,
        parentId: data.userMessageId,
    }
    return {user: userMessage, assistant: assistantMessage}
}

const DEFAULT_PLUGINS: PluginComponent[] = [
    {
        id: AI_SERVER_PLUGIN_TYPE.MCP,
        icon: PLUGIN_TYPE_ICONS[AI_SERVER_PLUGIN_TYPE.MCP],
        component: McpMarket,
        catalogExtras:(ctx )=> h(McpCatalogExtras, {ctx})
    },
    {
        id: AI_SERVER_PLUGIN_TYPE.SKILL,
        icon: PLUGIN_TYPE_ICONS[AI_SERVER_PLUGIN_TYPE.SKILL],
        component: SkillMarket,
        catalogExtras:(ctx)=> h(SkillCatalogExtras, {ctx})
    }
]

function mergePlugins(base: PluginComponent[], overrides: PluginOverride[], emit:SetupContext<AgentChatEmits>['emit']): PluginComponent[] {
    const merged = base.map(item => {
        const override = overrides.find(o => o.id === item.id)
        return override ? {...item, ...override} : item
    })
    for (const override of overrides) {
        if (override.component == null || merged.some(item => item.id === override.id)) {
            continue
        }
        merged.push({
            id: override.id,
            label: override.label,
            icon: override.icon ?? PLUGIN_TYPE_FALLBACK_ICON,
            component: override.component
        })
    }
    return merged
}

export function useAgentChat(
    props: {
        plugins: PluginOverride[]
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
        return {
            channel: session.metadata?.kind === AI_SERVER_EXECUTION_CHANNEL.CLIENT ? AI_SERVER_EXECUTION_CHANNEL.CLIENT : undefined,
        }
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
        beforeActive: () => senderRef.value?.flush(),
        onActive: onSessionActive,
        conversationHost: props.conversationHost,
        timeText: props.timeText,
    })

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
        const conversationId = String(session.id)
        const {user: userMessage, assistant: assistantMessage} = buildChatMessages(data, blocks, conversationId)
        appendMessages(userMessage, CHAT_BUBBLE_TYPE.USER, session.dataSource.elements, true)
        appendMessages(assistantMessage, CHAT_BUBBLE_TYPE.AI, session.dataSource.elements, true)
        await nextTick()
        bubbleListRef.value?.scrollTo({top: 'bottom', behavior: 'smooth'})
        onSessionActive(session)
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
                const plugin = plugins.find(p => p.id === data.id)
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
        ...sessions,
        applyChatResult,
        plugins,
        stream,
        install
    }
}
