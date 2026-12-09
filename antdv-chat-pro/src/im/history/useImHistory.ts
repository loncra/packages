import {type InjectionKey, nextTick, provide, type Ref} from 'vue'
import {revealAnchor} from '../../history'
import type {PageRequest, PageResult, RestResult} from '@loncra/client/commons'
import {emptyPageResult} from '@loncra/client/commons'
import {
    ChatMessageService,
    type UserChatMessageResponseBody,
    type UserChatParticipantEntity,
} from '@loncra/client/message'
import {
    appendMessages,
    applyHistoryPage,
    canLoadHistory,
    type ChatBubbleItem,
    type ChatRole,
    openPageEdges,
    pageEdgeBubble,
    prependNoMoreIfLast,
    stepPageNumber,
    type TextBlock,
    textBubble,
} from '@loncra/chat-core'

type HistoryBubble = ChatBubbleItem<TextBlock<string, unknown>>

export interface ImHistoryConversation {
    key: string
    data?: {
        room?: { id?: number }
    }
}

export interface ImHistorySession<TBubble extends HistoryBubble = HistoryBubble> {
    loading: boolean
    drawerOpen: boolean
    readableAnchorLoading?: boolean
    isOnFirstPage?: boolean
    isOnLastPage?: boolean
    participants: UserChatParticipantEntity[]
    item?: ImHistoryConversation
    dataSource: PageResult<TBubble>
}

export interface ImHistoryHost {
    noMoreText: () => string
    nowUnix: () => number
    readableSystemMessage: () => string
    resolveRole: (message: UserChatMessageResponseBody) => ChatRole
    beforeSwitch: () => Promise<void>
    scrollToBottom: () => void
    jumpToMessage: (key: string, flashPending?: boolean, block?: ScrollLogicalPosition) => void
}

export interface ImHistoryApi {
    loadMore: (tag: 'next' | 'previous') => Promise<void>
    jumpToHistoryMessage: (data: UserChatMessageResponseBody) => Promise<void>
    loadParticipant: (roomId: number) => Promise<void>
}

export const IM_HISTORY_KEY: InjectionKey<ImHistoryApi> = Symbol('im-history')

export function useImHistory<TSession extends ImHistorySession>(
    session: Ref<TSession>,
    host: ImHistoryHost,
) {
    let pageLock = false

    function active(): ImHistorySession {
        return session.value
    }

    async function loadPage(
        chatRoomId: number,
        number: number,
        append: boolean = false,
        clear: boolean = false,
    ): Promise<void> {
        const current = active()
        if (pageLock) {
            return
        }
        const request: PageRequest = {
            number,
            withoutReadableAnchor: current.readableAnchorLoading,
        }
        try {
            pageLock = true
            const result: RestResult<PageResult<UserChatMessageResponseBody>> =
                await ChatMessageService.histories(request, chatRoomId)
            const page = result?.data || emptyPageResult<UserChatMessageResponseBody>()
            applyHistoryPage(current, page, clear)
            for (const message of page.elements || []) {
                appendMessages(message, host.resolveRole(message), current.dataSource.elements, !append)
            }
        } finally {
            pageLock = false
        }
    }

    async function loadParticipant(roomId: number): Promise<void> {
        const result: RestResult<UserChatParticipantEntity[]> =
            await ChatMessageService.findRoomParticipant(roomId)
        if (result.data) {
            active().participants = result.data
        }
    }

    async function switchConversation(
        item: ImHistoryConversation,
        messageId?: number,
        reload: boolean = false,
    ): Promise<void> {
        const current = active()
        if (current.loading) {
            return
        }
        await host.beforeSwitch()
        if (current.item?.key === item.key && !reload) {
            current.item = {...current.item, ...item}
            return
        }
        current.loading = true
        current.drawerOpen = false
        try {
            current.item = item
            current.isOnFirstPage = true
            current.isOnLastPage = false
            current.dataSource = emptyPageResult()
            if (!current.item?.data?.room) {
                return
            }
            await loadParticipant(Number(current.item.data.room.id))
            if (!messageId) {
                await loadPage(Number(current.item.data.room.id), 1, false, reload)
                await nextTick()
                host.scrollToBottom()
            } else {
                await positioningMessage(messageId, Number(current.item.data.room.id))
            }
        } finally {
            current.loading = false
        }
    }

    async function loadMore(tag: 'next' | 'previous'): Promise<void> {
        await nextTick()
        const current = active()
        if (pageLock) {
            return
        }
        if (!canLoadHistory(current, tag)) {
            return
        }
        const roomId = Number(current.item?.data?.room?.id)
        if (!roomId) {
            return
        }
        const anchor = pageEdgeBubble(current.dataSource.elements, tag)
        current.dataSource.number = stepPageNumber(current.dataSource.number, tag)
        await loadPage(roomId, current.dataSource.number, tag === 'previous')
        await nextTick()
        if (anchor) {
            host.jumpToMessage(String(anchor.key), false, tag === 'next' ? 'nearest' : 'end')
        }
        prependNoMoreIfLast(
            current,
            tag,
            textBubble(host.nowUnix(), host.noMoreText()),
        )
    }

    async function jumpToAnchorPage(
        messageId: number,
        pageNumber: number,
        systemMessage?: string,
    ): Promise<void> {
        const current = active()
        openPageEdges(current)
        current.loading = true
        try {
            await loadPage(Number(current.item?.data?.room?.id), pageNumber, false, true)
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

    function showReadableAnchorButton(): boolean {
        const current = active()
        return !current.loading && !!current.dataSource?.metadata?.readableAnchorId
    }

    async function toReadableAnchor(): Promise<void> {
        const current = active()
        if (!current.item) {
            return
        }
        if (!current.dataSource?.metadata?.readableAnchorPage) {
            return
        }
        const readableAnchorId = current.dataSource.metadata.readableAnchorId
        if (!readableAnchorId) {
            return
        }
        current.readableAnchorLoading = true
        await jumpToAnchorPage(
            Number(readableAnchorId),
            Number(current.dataSource.metadata.readableAnchorPage),
            host.readableSystemMessage(),
        )
    }

    async function jumpToHistoryMessage(data: UserChatMessageResponseBody): Promise<void> {
        const current = active()
        if (!current.item) {
            return
        }
        current.drawerOpen = false
        await nextTick()
        const index = current.dataSource.elements.findIndex((item) => item.key === String(data.id))
        if (index >= 0) {
            const anchorBubble = current.dataSource.elements[index]
            if (!anchorBubble) {
                return
            }
            host.jumpToMessage(String(anchorBubble.key))
            return
        }
        await positioningMessage(Number(data.id), Number(current.item.data?.room?.id))
    }

    async function positioningMessage(messageId: number, roomId: number): Promise<void> {
        const current = active()
        if (!current.item) {
            return
        }
        try {
            current.loading = true
            const result: RestResult<number> = await ChatMessageService.positioningMessagePageNumber(
                roomId,
                messageId,
                current.dataSource.size,
            )
            if (result.data) {
                await jumpToAnchorPage(messageId, result.data)
            }
        } finally {
            current.loading = false
        }
    }

    const api: ImHistoryApi = {loadMore, jumpToHistoryMessage, loadParticipant}
    provide(IM_HISTORY_KEY, api)

    return {
        loadPage,
        switchConversation,
        loadMore,
        jumpToAnchorPage,
        showReadableAnchorButton,
        loadParticipant,
        toReadableAnchor,
        jumpToHistoryMessage,
    }
}
