import {type InjectionKey, nextTick, provide, type Ref} from 'vue'
import {revealAnchor} from '../../history'
import type {PageResult, RestResult} from '@loncra/client/commons'
import {getEnumValue} from '@loncra/client/commons'
import {type AgentConversationEntity, type AgentMessageEntity, AgentConversationService, CHAT_BUBBLE_TYPE,} from '@loncra/client/ai'
import {isWorkspaceConversation, workspaceSourceOfTruth} from '../conversation/useAgentConversations'
import {
    type AgentChatBubble,
    appendMessages,
    applyHistoryPage,
    canLoadHistory,
    type ChatBubbleItem,
    type ChatRole,
    openPageEdges,
    prependNoMoreIfLast,
    stepPageNumber,
    type TextBlock,
    textBubble,
} from '@loncra/chat-core'

/** Agent 消息气泡。系统行仍是共用 ChatBubbleItem，没有消息执行状态。 */
export type HistoryBubble = AgentChatBubble | ChatBubbleItem<TextBlock<string, unknown>>

export function isAgentChatBubble(item: HistoryBubble): item is AgentChatBubble {
    return (item.role === CHAT_BUBBLE_TYPE.USER || item.role === CHAT_BUBBLE_TYPE.AI)
        && 'id' in item
        && item.id != null
        && 'status' in item
        && item.status != null
}

const FALLBACK_PAGE_SIZE = 10

export interface AgentHistoryConversation extends AgentConversationEntity{
    loading: boolean
    isOnFirstPage?: boolean
    isOnLastPage?: boolean
    dataSource: PageResult<HistoryBubble>
}

export interface AgentHistoryHost {
    noMoreText: () => string
    nowUnix: () => number
    resolveRole: (message: AgentMessageEntity) => ChatRole
    scrollToBottom: () => void
    jumpToMessage: (key: string) => void
}

export interface AgentHistoryApi {
    loadMore: (tag: 'next' | 'previous') => Promise<void>
}

export const AGENT_HISTORY_KEY: InjectionKey<AgentHistoryApi> = Symbol('agent-history')

export function useAgentHistory<TSession extends AgentHistoryConversation>(
    session: Ref<TSession | undefined>,
    host: AgentHistoryHost,
) {
    let pageLock = false

    async function loadPage(number: number, clear: boolean = false): Promise<void> {
        const current = session.value
        if (!current || pageLock) {
            return
        }
        try {
            pageLock = true
            const result: RestResult<PageResult<AgentMessageEntity>> = await AgentConversationService.history(
                {number, size: current.dataSource.size || FALLBACK_PAGE_SIZE},
                String(current.id),
                workspaceSourceOfTruth(current),
            )
            if (!result.data) {
                return
            }
            applyHistoryPage(current, result.data, clear)
            for (const message of result.data.elements || []) {
                appendMessages(message, host.resolveRole(message), current.dataSource.elements)
            }
        } finally {
            pageLock = false
        }
    }

    async function loadMore(tag: 'next' | 'previous'): Promise<void> {
        await nextTick()
        const current = session.value
        if (!current || current.loading || pageLock) {
            return
        }
        if (!canLoadHistory(current, tag)) {
            return
        }
        current.dataSource.number = stepPageNumber(current.dataSource.number, tag)
        await loadPage(current.dataSource.number)
        await nextTick()
        prependNoMoreIfLast(current, tag, textBubble(host.nowUnix(), host.noMoreText()))
    }

    async function positioningMessage(messageId: string): Promise<void> {
        const current = session.value
        if (!current) {
            return
        }
        try {
            current.loading = true
            const result: RestResult<number> = await AgentConversationService.positioningPageNumber(
                String(current.id),
                messageId,
                current.dataSource.size || FALLBACK_PAGE_SIZE,
                workspaceSourceOfTruth(current),
            )
            if (result.data) {
                await jumpToAnchorPage(messageId, result.data)
            }
        } finally {
            current.loading = false
        }
    }

    async function jumpToAnchorPage(
        messageId: string,
        pageNumber: number,
        systemMessage?: string,
    ): Promise<void> {
        const current = session.value
        if (!current) {
            return
        }
        openPageEdges(current)
        current.loading = true
        try {
            await loadPage(pageNumber, true)
            await revealAnchor(
                current.dataSource.elements,
                messageId,
                systemMessage,
                host.nowUnix(),
                (key) => host.jumpToMessage(key),
            )
        } finally {
            current.loading = false
        }
    }

    async function switchConversation(
        conversation: Ref<TSession | undefined>,
        messageId?: string,
        reload: boolean = false,
    ): Promise<void> {
        if (!conversation.value || !isWorkspaceConversation(Number(getEnumValue(conversation.value.type)))) {
            return
        }
        if (!messageId) {
            const current = conversation.value
            current.loading = true
            try {
                current.isOnFirstPage = true
                current.isOnLastPage = false
                await loadPage(1, reload)
                await nextTick()
                host.scrollToBottom()
            } finally {
                current.loading = false
            }
        } else {
            await positioningMessage(messageId)
        }
    }

    const api: AgentHistoryApi = {loadMore}
    provide(AGENT_HISTORY_KEY, api)

    return {
        loadMore,
        switchConversation,
    }
}
