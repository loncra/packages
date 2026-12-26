import type {NameValueEnumMetadata} from '@loncra/client/commons'
import type {ThoughtChainItemType} from '@antdv-next/x'
import type {AgentAnswerBlock, AgentErrorBlock, AgentThinkBlock, AgentToolCallBlock,} from '@loncra/chat-core'

export interface AgentTokenUsage {
    id?: string
    usageType: NameValueEnumMetadata<string> | string
    inputTokens: number
    outputTokens: number
    cachedTokens: number
}

export interface BlockGroup {
    groupId: string
    thinkBlock?: AgentThinkBlock
    answerBlock?: AgentAnswerBlock
    toolBlocks: AgentToolCallBlock[]
    errorBlock?: AgentErrorBlock & { metadata?: { message?: string } }
}

export interface ThoughtChainItemDataType extends ThoughtChainItemType {
    data: AgentToolCallBlock
}
