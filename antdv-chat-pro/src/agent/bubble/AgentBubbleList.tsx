import {defineComponent, inject, type PropType, ref} from 'vue'
import type {RoleType} from '@antdv-next/x/dist/bubble/interface'
import {UserAvatar} from '@loncra/antdv-pro'
import type {PlatformUser, UserMetadata} from '@loncra/client/auth'
import {getEnumName, getEnumValue} from '@loncra/client/commons'
import {CHAT_BUBBLE_TYPE, STREAM_RUNNING_STATUS_VALUE} from '@loncra/client/ai'
import BubbleList from '../../bubble-list/BubbleList'
import {createBubbleListExpose} from '../../bubble-list'
import {DEFAULT_BUBBLE_LIST_ROLE} from '../../bubble-list'
import type {BubbleListExpose, BubbleListItem, BubbleSession} from '../../bubble-list'
import AgentAssistantContent from './AgentAssistantContent'
import AgentBubbleFooter from './AgentBubbleFooter'
import AgentUserContent from './AgentUserContent'
import {AGENT_HISTORY_KEY} from '../history/useAgentHistory'
import type {AgentAssistantItem, AgentBubbleFooterItem} from './types'
import {Alert} from "antdv-next";

function isLoading(item: BubbleListItem): boolean {
    if (!('status' in item)) {
        return false
    }
    const status = (item as BubbleListItem & { status?: unknown }).status
    if (status == null) {
        return false
    }
    return STREAM_RUNNING_STATUS_VALUE.includes(getEnumValue(status as number))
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
        session: {type: Object as PropType<BubbleSession>, required: true},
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
                        if (item.role === CHAT_BUBBLE_TYPE.AI) {
                            return item.content.length > 0 ? (
                                <AgentAssistantContent
                                    item={item as unknown as AgentAssistantItem}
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
                        return <AgentUserContent item={item}/>
                    },
                    footer: ({item}: { item: BubbleListItem }) => (
                        <AgentBubbleFooter item={item as unknown as AgentBubbleFooterItem}/>
                    ),
                    bubbleListAfter: () => slots.bubbleListAfter?.(),
                }}
            />
        )
    },
})

export default AgentBubbleList
