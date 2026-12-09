import {nextTick, onMounted, provide, ref} from 'vue'
import type {ChatRole} from '@loncra/chat-core'
import {appendMessages} from '@loncra/chat-core'
import {getEnumValue} from '@loncra/client/commons'
import {
    type AgentChatResponseBody,
    type AgentMessageEntity,
    type AgentStreamTransport,
    AI_SERVER_AGENT_CHAT_STATUS,
    AI_SERVER_EXECUTION_CHANNEL,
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
import type {AgentSession, Self} from './types'
import type {AgentSenderExpose} from './sender'
import type {BubbleListExpose} from '../bubble-list'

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

export function useAgentChat(
    props: {
        installs: UserPluginInstallResponseBody[]
        self: Self
        buildHeaders?: () => Record<string, string>
        transport?: AgentStreamTransport
        conversationHost?: Partial<AgentConversationHost>
        timeText?: (unix?: number) => string
    },
) {
    const chatLocale = useLocale('AgentChat')
    const senderRef = ref<AgentSenderExpose>()
    const bubbleListRef = ref<BubbleListExpose>()
    const current = ref<AgentSession>()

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

    onMounted(() => {
        void sessions.conversationApi.load()
    })

    return {
        senderRef,
        bubbleListRef,
        ...sessions,
        applyChatResult,
        stream,
    }
}
