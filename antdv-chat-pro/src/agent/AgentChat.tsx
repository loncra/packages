import {computed, defineComponent, type PropType} from 'vue'
import {Avatar, Flex, Splitter, SplitterPanel} from 'antdv-next'
import {Welcome} from '@antdv-next/x'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import {
    type AgentStreamTransport,
    type PluginInstallMetadata,
    type UserPluginInstallResponseBody
} from '@loncra/client/ai'
import type {AgentChatEmits, Self} from './types'
import type {AgentConversationHost} from './conversation'
import type {AgentHubPluginOverride} from './hub/types'
import {DataLoadingCard} from '@loncra/antdv-pro'
import {useLocale} from '../_util/useLocale'
import AgentConversationList from './conversation/AgentConversationList'
import AgentBubbleList from './bubble/AgentBubbleList'
import AgentSender from './sender/AgentSender'
import AgentHub from './hub/AgentHub'
import {useAgentChat} from './useAgentChat'
import useStyle, {AGENT_CHAT_PREFIX} from './style'
import {AGENT_CHAT_FILES_SIZE, AGENT_CHAT_PANE, AGENT_CHAT_SIDE_SIZE} from './constants.ts'
import WorkspaceFileEditor from './workspace-file-editor'

const AgentChat = defineComponent({
    name: 'LAgent',
    inheritAttrs: false,
    props: {
        installs: {type: Array as PropType<UserPluginInstallResponseBody[]>, default: () => []},
        self: {type: Object as PropType<Self>, required: true},
        buildHeaders: {type: Function as PropType<() => Record<string, string>>, default: undefined},
        transport: {type: Object as PropType<AgentStreamTransport>, default: undefined},
        conversationHost: {type: Object as PropType<Partial<AgentConversationHost>>, default: undefined},
        plugins: {type: Array as PropType<AgentHubPluginOverride[]>, default: () => []},
        timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
        prefixCls: String,
        rootClass: String,
    },
    emits: Object as unknown as AgentChatEmits,
    setup(props, {emit, slots, attrs}) {
        const chatLocale = useLocale('AgentChat')
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-chat', props.prefixCls ?? AGENT_CHAT_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const chat = useAgentChat(props, emit)

        return () => {
            const {class: attrClass, style: attrStyle, ...rest} = attrs
            const target = chat.target.value
            const conversation = target?.conversation
            const hasMessages = (conversation?.dataSource.elements.length ?? 0) > 0
            const showFiles = Boolean(target) && chat.pane.value !== AGENT_CHAT_PANE.HUB
            const cls = (name: string) => `${prefixCls.value}-${name}`
            const rootClass = classNames(
                prefixCls.value,
                hashId.value,
                cssVarCls.value,
                props.rootClass,
                attrClass as string,
            )
            return (
                <DataLoadingCard
                    {...rest}
                    spin={false}
                    class={rootClass}
                    style={attrStyle}
                    classes={{
                        card: {
                            body: cls('card-body'),
                            header: cls('card-header'),
                        }
                    }}
                    v-slots={{
                        extra: () => conversation?.name ?? '',
                        default: () => (
                            <Splitter
                                class={cls('splitter')}
                                onResize={(sizes: number[]) => chat.applySplitterSizes(sizes, showFiles)}
                                onCollapse={(collapsed: boolean[], sizes: number[]) => {
                                    chat.applySplitterCollapse(collapsed, sizes, showFiles)
                                }}
                            >
                                <SplitterPanel
                                    class={cls('side')}
                                    size={showFiles ? chat.sideSize.value : undefined}
                                    defaultSize={AGENT_CHAT_SIDE_SIZE.DEFAULT}
                                    collapsible={{start: true, end: true,showCollapsibleIcon:true}}
                                    min={AGENT_CHAT_SIDE_SIZE.MIN}
                                    max={AGENT_CHAT_SIDE_SIZE.MAX}
                                >
                                    <AgentConversationList
                                        items={chat.conversations.value}
                                        loading={chat.conversationApi.loading.value}
                                        selectedKeys={chat.selectedKeys.value}
                                        openKeys={chat.openKeys.value}
                                        self={props.self}
                                        host={chat.host}
                                        actions={chat.conversationApi}
                                        onUpdate:selectedKeys={(keys: string[]) => chat.selectedKeys.value = keys}
                                        onUpdate:openKeys={(keys: string[]) => chat.openKeys.value = keys}
                                    />
                                </SplitterPanel>
                                <SplitterPanel
                                    class={cls('main')}
                                    size={showFiles ? chat.mainSize.value : undefined}
                                >
                                    {chat.pane.value === AGENT_CHAT_PANE.HUB
                                        ? (
                                            <AgentHub
                                                installs={props.installs}
                                                workspaces={chat.workspaces.value}
                                                self={props.self}
                                                plugins={chat.plugins}
                                                timeText={props.timeText}
                                                onInstalled={(result: UserPluginInstallResponseBody[]) => emit('pluginInstalled', result)}
                                                onUninstalled={(event: PluginInstallMetadata) => emit('pluginUninstalled', event)}
                                            />
                                        )
                                        : (
                                            <div class={cls('column')}>
                                                <div class={cls('stage')}>
                                                    {conversation && hasMessages
                                                        ?
                                                            <AgentBubbleList
                                                                ref={chat.bubbleListRef}
                                                                session={conversation}
                                                                user={props.self}
                                                                onResume={(id: string) => chat.stream.connect(id, false)}
                                                                v-slots={{
                                                                    assistantAvatar: () => <Avatar
                                                                        size="large">{slots.agentAvatar?.()}</Avatar>,
                                                                }}
                                                            />

                                                        :
                                                            <Flex class={cls('welcome')} justify="center"
                                                                  align="center">
                                                                <Welcome
                                                                    variant="borderless"
                                                                    title={chatLocale.value.welcomeTitle}
                                                                    description={chatLocale.value.welcomeDescription}
                                                                    v-slots={{
                                                                        icon: () => <div
                                                                            class={cls('welcome-icon')}>{slots.agentAvatar?.()}</div>,
                                                                    }}
                                                                />
                                                            </Flex>
                                                        }
                                                </div>
                                                {
                                                target ?
                                                    <div class={cls('footer')}>
                                                        <AgentSender
                                                            ref={chat.senderRef}
                                                            self={props.self}
                                                            target={target}
                                                            plugins={chat.plugins}
                                                            installs={props.installs}
                                                            onSent={chat.applyChatResult}
                                                        />
                                                    </div>
                                                : null
                                                }
                                            </div>
                                        )}
                                </SplitterPanel>
                                {showFiles && target ? (
                                    <SplitterPanel
                                        class={cls('files')}
                                        size={chat.filesCollapsed.value ? 0 : chat.filesSize.value}
                                        defaultSize={AGENT_CHAT_FILES_SIZE.DEFAULT}
                                        min={AGENT_CHAT_FILES_SIZE.MIN}
                                        max={AGENT_CHAT_FILES_SIZE.MAX}
                                        collapsible={{start: true, end: true,showCollapsibleIcon:true}}
                                        destroyOnHidden={false}
                                    >
                                        <WorkspaceFileEditor
                                            ref={chat.workspaceFileRef}
                                            key={String(target.workspace.id)}
                                            workspaceId={String(target.workspace.id)}
                                            sourceOfTruth={chat.filesSourceOfTruth.value!}
                                            name={target.workspace.name}
                                            height="100%"
                                            fallback={chat.host.fileFallback
                                                ? (node) => chat.host.fileFallback?.({node, workspace: target.workspace})
                                                : undefined}
                                        />
                                    </SplitterPanel>
                                ) : null}
                            </Splitter>
                        ),
                    }}
                />
            )
        }
    },
})

export default AgentChat
