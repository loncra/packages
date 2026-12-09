import {type InjectionKey, nextTick, provide, type Ref} from 'vue'
import {revealAnchor} from '../../history'
import type {PageResult, RestResult} from '@loncra/client/commons'
import {getEnumValue} from '@loncra/client/commons'
import {type AgentMessageEntity, AgentService, AI_SERVER_EXECUTION_CHANNEL,} from '@loncra/client/ai'
import {isWorkspaceConversation} from '../conversation/useAgentConversations'
import {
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

export type HistoryBubble = ChatBubbleItem<TextBlock<string, unknown>>

const FALLBACK_PAGE_SIZE = 10

export interface AgentHistoryConversation {
    id?: string
    type?: unknown
    metadata?: Record<string, unknown>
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

    function active(): AgentHistoryConversation | undefined {
        return session.value
    }

    async function loadPage(number: number, clear: boolean = false): Promise<void> {
        const current = active()
        if (!current || pageLock) {
            return
        }
        try {
            pageLock = true
            const result: RestResult<PageResult<AgentMessageEntity>> = await AgentService.histories(
                {number, size: current.dataSource.size || FALLBACK_PAGE_SIZE},
                String(current.id),
                current.metadata?.kind === AI_SERVER_EXECUTION_CHANNEL.CLIENT ? AI_SERVER_EXECUTION_CHANNEL.CLIENT : undefined,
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
        const current = active()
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
        const current = active()
        if (!current) {
            return
        }
        try {
            current.loading = true
            const result: RestResult<number> = await AgentService.positioningMessagePageNumber(
                String(current.id),
                messageId,
                current.dataSource.size || FALLBACK_PAGE_SIZE,
                current.metadata?.kind === AI_SERVER_EXECUTION_CHANNEL.CLIENT ? AI_SERVER_EXECUTION_CHANNEL.CLIENT : undefined,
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
        const current = active()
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
