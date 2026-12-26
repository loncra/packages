import {computed, defineComponent, h, type PropType} from 'vue'
import {Alert, Button, Card, Empty, Flex, Space, Typography} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import {ThoughtChain} from '@antdv-next/x'
import {CheckOutlined, CloseOutlined, CodeOutlined, RightOutlined} from '@antdv-next/icons'
import type {AgentToolCallBlock} from '@loncra/chat-core'
import {AI_SERVER_AGENT_TOOL_BLOCK_STATUS} from '@loncra/client/ai'
import {useLocale} from '../../../_util/useLocale.ts'
import useStyle, {AGENT_BUBBLE_PREFIX} from '../style'
import {findToolConfirmedItem, toThoughtChainItem} from '../useAgentAssistantContent.ts'
import type {BlockGroup, ThoughtChainItemDataType} from '../types.ts'
import type {ToolCallPluginComponent} from "./types.ts";
import AgentMarkdownToolContent from "./contents/AgentMarkdownToolContent.tsx";
import {DEFAULT_PLUGIN} from "./constants.ts";

function chainItem(slot: {
    item: { data?: AgentToolCallBlock; title?: unknown; status?: string }
}): ThoughtChainItemDataType {
    return slot.item as ThoughtChainItemDataType
}

const AgentToolCallCard = defineComponent({
    name: 'LAgentToolCallCard',
    props: {
        group: {type: Object as PropType<BlockGroup>, required: true},
        expanded: {type: Boolean, required: true},
        plugins:{type:Array as PropType<ToolCallPluginComponent[]>, default:[]}
    },
    emits: {
        toggle: () => true,
        decide: (_tool: AgentToolCallBlock, _confirmed: boolean) => true,
        decideAll: (_tools: AgentToolCallBlock[], _confirmed: boolean) => true,
    },
    setup(props, {emit}) {
        const locale = useLocale('AgentBubble')
        const toolCalLocale = useLocale('AgentBubbleToolCall')
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-bubble', AGENT_BUBBLE_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)

        const pendingTools = computed(() => findToolConfirmedItem(props.group.toolBlocks))
        const items = computed(() => props.group.toolBlocks.map(toThoughtChainItem))


        const plugins = computed(() => [
            ...new Map<string, ToolCallPluginComponent>(
                [...DEFAULT_PLUGIN, ...props.plugins].map(p => [p.kind, p]),
            ).values(),
        ])

        function renderTitle() {
            const pending = pendingTools.value.length > 0
            return (
                <Flex gap="small" justify={pending ? 'space-between' : undefined} align="center">
                    <span
                        class={pending ? undefined : `${prefixCls.value}-tool-toggle`}
                        onClick={() => {
                            if (!pending) {
                                emit('toggle')
                            }
                        }}
                    >
                      <Space>
                        <CodeOutlined/>
                        <span>{locale.value.toolCall}</span>
                          {pending
                              ? null
                              : (
                                  <RightOutlined
                                      class={classNames(
                                          `${prefixCls.value}-tool-arrow`,
                                          props.expanded && `${prefixCls.value}-tool-arrow-open`,
                                      )}
                                  />
                              )}
                      </Space>
                    </span>
                    {pendingTools.value.length > 1
                        ? (
                            <Space>
                                <Button
                                    size="small"
                                    type="primary"
                                    onClick={(event) => {
                                        event.stopPropagation()
                                        emit('decideAll', props.group.toolBlocks, true)
                                    }}
                                    v-slots={{icon: () => <CheckOutlined/>}}
                                >
                                    {locale.value.allowAll}
                                </Button>
                                <Button
                                    size="small"
                                    danger
                                    onClick={(event) => {
                                        event.stopPropagation()
                                        emit('decideAll', props.group.toolBlocks, false)
                                    }}
                                    v-slots={{icon: () => <CloseOutlined/>}}
                                >
                                    {locale.value.rejectAll}
                                </Button>
                            </Space>
                        )
                        : null}
                </Flex>
            )
        }

        function renderThoughtChainTitle(item: ThoughtChainItemDataType) {
            const renderer = plugins.value.find(s => s.kind === item.data.name)
            return (
                <Typography.Text
                    delete={item.status === 'abort'}
                    type={item.status === 'abort' ? 'secondary' : undefined}
                >
                    {renderer?.localeKey ? (toolCalLocale.value[renderer.localeKey] || item.title) : item.title }
                </Typography.Text>
            )
        }

        function renderThoughtChainContent(item: ThoughtChainItemDataType) {
            const shared = {
                prefixCls: prefixCls.value,
                hashId: hashId.value,
                cssVarCls: cssVarCls.value,
            }
            if (item.data.resultState === 'error') {
                return <Alert type="error" title={item.data.outputText || ''} showIcon />
            }
            if (!item.data.outputText) {
                return <Empty />
            }
            const renderer = plugins.value.find(s => s.kind === item.data.name)
            if (!renderer?.component) {
                return <AgentMarkdownToolContent output={item.data.outputText || ''} {...shared}/>
            }
            return h(renderer.component, {output: item.data.outputText || '', ...shared})
        }

        function renderContent() {
            if (!props.expanded) {
                return ;
            }

            return (
                <div class={`${prefixCls.value}-tool-body`}>
                    <ThoughtChain
                        items={items.value}
                        v-slots={{
                            title: (slot: { item: ThoughtChainItemDataType }) => renderThoughtChainTitle(chainItem(slot)),
                            content: (slot: {item: ThoughtChainItemDataType}) => renderThoughtChainContent(chainItem(slot)),
                            footer: (slot: { item: ThoughtChainItemDataType }) => {
                                const data = chainItem(slot).data
                                if (data?.hitlStatus !== AI_SERVER_AGENT_TOOL_BLOCK_STATUS.PENDING || data.userConfirmed !== undefined) {
                                    return null
                                }
                                return (
                                    <Space>
                                        <Button
                                            size="small"
                                            type="primary"
                                            onClick={() => emit('decide', data, true)}
                                            v-slots={{icon: () => <CheckOutlined/>}}
                                        >
                                            {locale.value.allow}
                                        </Button>
                                        <Button
                                            size="small"
                                            danger
                                            onClick={() => emit('decide', data, false)}
                                            v-slots={{icon: () => <CloseOutlined/>}}
                                        >
                                            {locale.value.reject}
                                        </Button>
                                    </Space>
                                )
                            },
                        }}
                    />
                </div>
            )
        }

        return () => (
            <Card
                size="small"
                class={`${prefixCls.value}-tool`}
                v-slots={{title: () => renderTitle()}}
            >
                {renderContent()}
            </Card>
        )
    },
})

export default AgentToolCallCard
