import {computed, defineComponent, h, nextTick, type PropType, type VNode} from 'vue'
import {Button, Divider, Flex, Input, Menu, type MenuItemType, SpaceCompact, Typography} from 'antdv-next'
import {ActionButton, type ResolvedAction} from '@loncra/antdv-pro'
import {
    CheckCircleOutlined,
    CheckOutlined,
    CloseCircleOutlined,
    CloseOutlined,
    CloudServerOutlined,
    CommentOutlined,
    DeleteOutlined,
    EditOutlined,
    FolderOutlined,
    LoadingOutlined,
    PlusOutlined,
    QuestionCircleOutlined,
    ShopOutlined,
    StopOutlined,
} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import {useLocale} from '../../_util/useLocale'
import {getEnumValue} from '@loncra/client/commons'
import {AI_SERVER_AGENT_CHAT_STATUS} from '@loncra/client/ai'
import {AUTH_SERVER_OWNERSHIP, AuthServerService} from '@loncra/client/auth'
import {agentMenuKeys, isCustomizeWorkspace, isDefaultWorkspace, isWorkspaceConversation} from './useAgentConversations'
import ConversationList from '../../conversation/ConversationList'
import type {ConversationNode} from '../../conversation'
import useStyle, {AGENT_CONVERSATION_PREFIX} from './style/index'
import type {AgentConversationLocale} from '../../locale'
import type {Self} from '../types'
import type {
    AgentConversationActions,
    AgentConversationHost,
    AgentConversationMenuKey,
    AgentConversationRecord,
} from './types'
import {ownershipIconOf} from "../hub/useOwnershipOptions.ts";

const STATUS_ICON = {
    [AI_SERVER_AGENT_CHAT_STATUS.READY]: {icon: CommentOutlined, className: 'secondary'},
    [AI_SERVER_AGENT_CHAT_STATUS.RUNNING]: {icon: LoadingOutlined, className: 'running'},
    [AI_SERVER_AGENT_CHAT_STATUS.REQUEST_STOP]: {icon: QuestionCircleOutlined, className: 'warning'},
    [AI_SERVER_AGENT_CHAT_STATUS.STOPPED]: {icon: StopOutlined, className: 'warning'},
    [AI_SERVER_AGENT_CHAT_STATUS.COMPLETED]: {icon: CheckCircleOutlined, className: 'success'},
    [AI_SERVER_AGENT_CHAT_STATUS.FAILED]: {icon: CloseCircleOutlined, className: 'error'},
} as const

function menuOf(
    item: AgentConversationRecord,
    host: AgentConversationHost,
    locale: AgentConversationLocale,
): MenuItemType[] {
    const labels: Record<AgentConversationMenuKey, MenuItemType> = {
        create: {
            key: 'create',
            label: locale.createAgent,
            icon: () => <PlusOutlined/>,
        },
        rename: {
            key: 'rename',
            label: locale.rename,
            icon: () => <EditOutlined/>,
        },
        delete: {
            key: 'delete',
            danger: true,
            label: locale.delete,
            icon: () => <DeleteOutlined/>,
        },
    }
    const keys = host.menuKeys?.(item) ?? agentMenuKeys(getEnumValue(item.type))
    const items: MenuItemType[] = []
    for (const key of keys) {
        if (key === 'delete' && keys.length > 1) {
            items.push({type: 'divider'})
        }
        items.push(labels[key])
    }
    return items
}

function renderEditor(
    item: AgentConversationRecord,
    locale: AgentConversationLocale,
    loading: boolean,
    actions: AgentConversationActions,
    prefix?: VNode,
) {
    return (
        <SpaceCompact size="small" block>
            <Input
                value={item.name}
                placeholder={locale.workspacePlaceholder}
                disabled={loading}
                autoFocus
                prefix={prefix}
                onVnodeMounted={(vnode: VNode) => {
                    const exposed = vnode.component?.exposed as { focus?: () => void } | null
                    void nextTick(() => exposed?.focus?.())
                }}
                onUpdate:value={(value: string) => item.name = value}
                onPressEnter={() => actions.confirmEdit(item)}
            />
            <Button
                type="primary"
                loading={loading}
                onClick={() => actions.confirmEdit(item)}
                v-slots={{icon: () => <CheckOutlined/>}}
            />
            <Button
                type="primary"
                danger
                disabled={loading}
                onClick={() => actions.cancelEdit(item)}
                v-slots={{icon: () => <CloseOutlined/>}}
            />
        </SpaceCompact>
    )
}

const AgentConversationList = defineComponent({
    name: 'LAgentConversationList',
    props: {
        items: {type: Array as PropType<AgentConversationRecord[]>, required: true},
        loading: {type: Boolean, default: false},
        selectedKeys: {type: Array as PropType<string[]>, required: true},
        openKeys: {type: Array as PropType<string[]>, required: true},
        host: {type: Object as PropType<AgentConversationHost>, required: true},
        actions: {type: Object as PropType<AgentConversationActions>, required: true},
        self: {type: Object as PropType<Self>, default: undefined},
    },
    emits: {
        'update:selectedKeys': (_keys: string[]) => true,
        'update:openKeys': (_keys: string[]) => true,
    },
    setup(props, {emit}) {
        const locale = useLocale('AgentConversation')
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-conversation', AGENT_CONVERSATION_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)

        function renderIcon(item: AgentConversationRecord) {
            const type = getEnumValue(item.type)
            if (!isWorkspaceConversation(type)) {
                return null
            }
            const status = getEnumValue(item.status as number)
            const spec = STATUS_ICON[status as keyof typeof STATUS_ICON]
                ?? STATUS_ICON[AI_SERVER_AGENT_CHAT_STATUS.READY]
            return h(spec.icon, {class: `${prefixCls.value}-${spec.className}`})
        }

        function isWorkspaceItem(item: AgentConversationRecord): boolean {
            const type = getEnumValue(item.type)
            return isDefaultWorkspace(type) || isCustomizeWorkspace(type)
        }

        function renderLabel(node: ConversationNode) {
            const item = lookup.get(node.key)
            if (item == null || !isWorkspaceItem(item)) {
                return (
                    <Typography.Text class={`${prefixCls.value}-name`} ellipsis>
                        {node.name}
                    </Typography.Text>
                )
            }
            return (
                <Flex align="center" gap="small" flex={1} class={`${prefixCls.value}-workspace-label`}>
                    {renderWorkspaceIcon(item)}
                    <Typography.Text class={`${prefixCls.value}-name`} ellipsis>
                        {node.name}
                    </Typography.Text>
                </Flex>
            )
        }

        function renderWorkspaceIcon(item: AgentConversationRecord): VNode | undefined {
            if (!isWorkspaceItem(item)) {
                return undefined
            }
            return h(ownershipIconOf(getEnumValue(item.ownership)), {class: `${prefixCls.value}-${item.tone}`})
        }

        function onMenu(key: string, item: AgentConversationRecord) {
            if (key === 'create') {
                props.host.onOpen(item)
                return
            }
            if (key === 'rename') {
                props.actions.startRename(item)
                return
            }
            if (key === 'delete') {
                void props.actions.remove(item)
            }
        }

        function toNode(item: AgentConversationRecord, lookup: Map<string, AgentConversationRecord>): ConversationNode {
            const key = String(item.key ?? item.id)
            lookup.set(key, item)
            const isConversationItem = isWorkspaceConversation(getEnumValue(item.type))
            const children = (item.children || []) as AgentConversationRecord[]
            return {
                key,
                name: item.name ?? '',
                editing: item.editing,
                timeText: isConversationItem && item.creationTime != null
                    ? props.host.timeText(item.creationTime)
                    : undefined,
                children: children.length > 0 ? children.map((child) => toNode(child, lookup)) : undefined,
            }
        }

        const lookup = new Map<string, AgentConversationRecord>()

        function buildCreateActions(workspaceActions: ResolvedAction[]): ResolvedAction[] {
            const enterpriseOwner = AuthServerService.isEnterpriseOwner(props.self)
            const createActions: ResolvedAction[] = [
                {
                    id: 'create-personal',
                    label: enterpriseOwner || workspaceActions.length > 0 ? locale.value.createPersonalWorkspace : undefined,
                    icon: enterpriseOwner || workspaceActions.length > 0 ? <CloudServerOutlined/> : <PlusOutlined/>,
                    disabled: props.loading,
                    run: () => props.actions.startCreate(AUTH_SERVER_OWNERSHIP.USER),
                },
            ]
            if (enterpriseOwner) {
                createActions.push({
                    id: 'create-enterprise',
                    label: locale.value.createEnterpriseWorkspace,
                    icon: <ShopOutlined/>,
                    disabled: props.loading,
                    run: () => props.actions.startCreate(AUTH_SERVER_OWNERSHIP.ENTERPRISE),
                })
            }
            return [...createActions, ...workspaceActions]
        }

        return () => {
            lookup.clear()
            const nodes = props.items.map((item) => toNode(item, lookup))
            const workspaceActions = props.host.workspaceActions?.({refresh: props.actions.load}) ?? []
            return (
                <ConversationList
                    class={classNames(prefixCls.value, hashId.value, cssVarCls.value)}
                    items={nodes}
                    loading={props.loading}
                    selectedKeys={props.selectedKeys}
                    openKeys={props.openKeys}
                    onUpdate:selectedKeys={(keys: string[]) => emit('update:selectedKeys', keys)}
                    onUpdate:openKeys={(keys: string[]) => emit('update:openKeys', keys)}
                    onActive={(key: string) => {
                        const item = lookup.get(key)
                        if (item) {
                            props.host.onOpen(item)
                        }
                    }}
                    v-slots={{
                        header: () => (
                            <>
                                <div class={`${prefixCls.value}-header`}>
                                    <Button
                                        block
                                        type="primary"
                                        onClick={() => props.host.onOpenPluginMarket()}
                                        v-slots={{icon: () => <ShopOutlined/>}}
                                    >
                                        {locale.value.pluginMarket}
                                    </Button>
                                </div>
                                <Divider plain titlePlacement="start" class={`${prefixCls.value}-divider-flush`}>
                                    <Flex align="center" gap="small">
                                        <FolderOutlined/>
                                        <span>{locale.value.workspaceTitle}</span>
                                        <ActionButton
                                            size="small"
                                            type="text"
                                            triggerIcon={<PlusOutlined/>}
                                            actions={buildCreateActions(workspaceActions)}
                                        />
                                    </Flex>
                                </Divider>
                            </>
                        ),
                        label: (node: ConversationNode) => renderLabel(node),
                        icon: (node: ConversationNode) => {
                            const item = lookup.get(node.key)
                            return item && !item.editing ? renderIcon(item) : null
                        },
                        editor: (node: ConversationNode) => {
                            const item = lookup.get(node.key)
                            return item ? renderEditor(item, locale.value, props.loading, props.actions, renderWorkspaceIcon(item)) : null
                        },
                        actions: (node: ConversationNode) => {
                            const item = lookup.get(node.key)
                            if (!item || menuOf(item, props.host, locale.value).length === 0) {
                                return null
                            }
                            return (
                                <Menu
                                    items={menuOf(item, props.host, locale.value)}
                                    onClick={(info: { key: string | number }) => onMenu(String(info.key), item)}
                                />
                            )
                        },
                    }}
                />
            )
        }
    },
})

export default AgentConversationList
