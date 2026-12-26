import {defineComponent, inject, type PropType, ref} from 'vue'
import type {RoleType} from '@antdv-next/x/dist/bubble/interface'
import {UserAvatar} from '@loncra/antdv-pro'
import type {PlatformUser, UserMetadata} from '@loncra/client/auth'
import {getEnumName, getEnumValue} from '@loncra/client/commons'
import {CHAT_BUBBLE_TYPE, STREAM_RUNNING_STATUS_VALUE} from '@loncra/client/ai'
import BubbleList from '../../bubble-list/BubbleList'
import type {BubbleListExpose, BubbleListItem} from '../../bubble-list'
import {createBubbleListExpose, DEFAULT_BUBBLE_LIST_ROLE} from '../../bubble-list'
import AgentAssistantContent from './AgentAssistantContent'
import AgentBubbleFooter from './AgentBubbleFooter'
import AgentUserContent from './AgentUserContent'
import {AGENT_HISTORY_KEY, type HistoryBubble, isAgentChatBubble} from '../history/useAgentHistory'
import type {AgentSession} from '../types'
import {Alert} from "antdv-next";

function asHistoryBubble(item: BubbleListItem): HistoryBubble {
    return item as HistoryBubble
}

function isLoading(item: BubbleListItem): boolean {
    const bubble = asHistoryBubble(item)
    if (!isAgentChatBubble(bubble) || bubble.role !== CHAT_BUBBLE_TYPE.AI) {
        return false
    }
    return STREAM_RUNNING_STATUS_VALUE.includes(getEnumValue(bubble.status as number))
}

const role = {
    ...DEFAULT_BUBBLE_LIST_ROLE,
    ai: (data: BubbleListItem) => {
        const isContentEmpty = !data.content || data.content.length <= 0
        const isRunning = isLoading(data)
        return {
            ...DEFAULT_BUBBLE_LIST_ROLE.ai,
            variant: 'borderless',
            shape: 'round',
            loading: isContentEmpty && isRunning,
        }
    },
} as RoleType

const AgentBubbleList = defineComponent({
    name: 'LAgentBubbleList',
    props: {
        session: {type: Object as PropType<AgentSession>, required: true},
        user: {
            type: Object as PropType<PlatformUser | UserMetadata>,
            default: undefined,
        },
    },
    emits: {
        resume: (_assistantMessageId: string) => true,
    },
    setup(props, {emit, slots, expose}) {
        const history = inject(AGENT_HISTORY_KEY, null)
        const listRef = ref<BubbleListExpose>()

        expose(createBubbleListExpose(listRef))

        return () => (
            <BubbleList
                ref={listRef}
                session={props.session}
                role={role}
                isLoading={isLoading}
                onLoadPage={(tag: 'next' | 'previous') => {
                    void history?.loadMore(tag)
                }}
                v-slots={{
                    avatar: ({item}: { item: BubbleListItem }) => {
                        if (item.role === CHAT_BUBBLE_TYPE.USER) {
                            return <UserAvatar user={props.user} {...({size: 'large'} as Record<string, unknown>)} />
                        }
                        return slots.assistantAvatar?.()
                    },
                    contentRender: ({item}: { item: BubbleListItem }) => {
                        const bubble = asHistoryBubble(item)
                        if (bubble.role === CHAT_BUBBLE_TYPE.AI) {
                            return bubble.content.length > 0 && isAgentChatBubble(bubble) ? (
                                <AgentAssistantContent
                                    item={bubble}
                                    onResume={(id: string) => emit('resume', id)}
                                />
                            ) : (
                                <Alert
                                    type="warning"
                                    showIcon
                                    message={props.session.status == null ? '' : getEnumName(props.session.status)}
                                />
                            )
                        }
                        return <AgentUserContent item={bubble}/>
                    },
                    footer: ({item}: { item: BubbleListItem }) => {
                        const bubble = asHistoryBubble(item)
                        return isAgentChatBubble(bubble)
                            ? <AgentBubbleFooter item={bubble}/>
                            : null
                    },
                    bubbleListAfter: () => slots.bubbleListAfter?.(),
                }}
            />
        )
    },
})

export default AgentBubbleList
