import type {VNodeChild} from 'vue'
import type {ResolvedAction} from '@loncra/antdv-pro'
import type {AgentConversationEntity} from '@loncra/client/ai'
import type {FileViewNode} from '../../file-view'

export interface AgentConversationRecord extends AgentConversationEntity {
    editing?: boolean
    original?: string
    tone?: string
}

export interface AgentConversationHost {
    timeText: (unix?: number) => string
    onOpen: (item: AgentConversationRecord) => void
    onOpenPluginMarket: () => void
    afterLoad: (items: AgentConversationRecord[]) => void
    conversationsLoader?: () => Promise<AgentConversationRecord[]>
    displayName?: (item: AgentConversationRecord) => string | undefined
    iconTone?: (item: AgentConversationRecord) => string | undefined
    menuKeys?: (item: AgentConversationRecord) => AgentConversationMenuKey[] | undefined
    onRemove?: (item: AgentConversationRecord) => Promise<boolean>
    onWorkspaceRemoved?: (item: AgentConversationRecord) => void
    workspaceActions?: (api: { refresh: () => Promise<void> }) => ResolvedAction[]
    fileFallback?: (props: {
        node: FileViewNode
        workspace: AgentConversationRecord
    }) => VNodeChild
}

export type AgentConversationMenuKey = 'create' | 'rename' | 'delete'

export interface AgentConversationActions {
    load: (switchItemId?: string) => Promise<void>
    startCreate: (ownership: number) => void
    startRename: (item: AgentConversationRecord) => void
    cancelEdit: (item: AgentConversationRecord) => void
    confirmEdit: (item: AgentConversationRecord) => void
    remove: (item: AgentConversationRecord) => void
}
