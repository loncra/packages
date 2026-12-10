import {getEnumValue, isEnumValue} from '@loncra/client/commons'
import {EXECUTE_STATUS_TYPE} from '@loncra/client'
import {AI_SERVER_AGENT_CHAT_TYPE, CHAT_BUBBLE_TYPE, STREAM_RUNNING_STATUS_VALUE} from '@loncra/client/ai'
import type {InstructionItem} from '@loncra/antdv-chat'
import type {AgentConversationRecord} from '../conversation'
import {isDefaultWorkspace} from '../conversation'
import type {AgentSession} from '../types'
import {catalogItemKey} from "./agentMenus.tsx";

export function filterInstruction(keyword: string, dataSource: InstructionItem[]): InstructionItem[] {
    const query = keyword.trim().toLowerCase()
    if (!query) {
        return dataSource
    }
    return dataSource.filter((item) => item.value.toLowerCase().includes(query))
}

export function isCatalogItemDisabled(item: InstructionItem): boolean {
    return !isEnumValue(item.metadata?.status, EXECUTE_STATUS_TYPE.SUCCESS)
}

export function slashSelectedKeys(items: InstructionItem[], activeIndex: number): string[] {
    const item = items[activeIndex]
    const group = item?.metadata?.slotPrefix
    if (!item?.id || !group) {
        return []
    }
    return [catalogItemKey(item)]
}

export function runningSession(session: AgentSession | undefined): boolean {
    if (!session) {
        return false
    }
    return session.dataSource.elements.some((item) => {
        if (item.role !== CHAT_BUBBLE_TYPE.AI) {
            return false
        }
        const status = (item as { status?: unknown }).status
        if (status == null) {
            return false
        }
        return STREAM_RUNNING_STATUS_VALUE.includes(getEnumValue(status as number))
    })
}

export function typeColor(type: number): string {
    if (isEnumValue(type, AI_SERVER_AGENT_CHAT_TYPE.ASK)) {
        return 'cyan'
    }
    if (isEnumValue(type, AI_SERVER_AGENT_CHAT_TYPE.PLAN)) {
        return 'pink'
    }
    return 'purple'
}

const TONE_COLORS: Record<string, string> = {primary: 'blue', success: 'green', warning: 'gold'}

export function workspaceChipColor(workspace: AgentConversationRecord, tone: string | undefined): string {
    if (tone !== undefined) {
        return TONE_COLORS[tone] ?? 'default'
    }
    return isDefaultWorkspace(getEnumValue(workspace.type)) ? 'blue' : 'green'
}
