import {
    formUrlEncoded,
    type IdValueMetadata,
    type PageRequest,
    type PageResult,
    type RestResult,
    SYSTEM_MODULE_NAME,
} from '../../commons'
import {http, modulePrefix} from '../../http'
import type {AgentConversationEntity, AgentMessageEntity, SourceOfTruthMetadata,} from '../domain/agent.ts'

export class AgentConversationService {
    static get BASE_URL(): string {
        return modulePrefix(SYSTEM_MODULE_NAME.AI_SERVER)
    }

    static get SERVICE_URL(): string {
        return AgentConversationService.BASE_URL + '/agent/conversation'
    }

    static get MESSAGE_URL(): string {
        return AgentConversationService.SERVICE_URL + '/message'
    }

    static get HISTORY_URL(): string {
        return AgentConversationService.MESSAGE_URL + '/history'
    }

    static get MESSAGE_POSITIONING_PAGE_NUMBER_URL(): string {
        return AgentConversationService.MESSAGE_URL + '/positioning/page/number'
    }

    static createWorkspace(
        name: string,
        sourceOfTruth: SourceOfTruthMetadata,
    ): Promise<RestResult<string>> {
        return http().request({
            url: AgentConversationService.SERVICE_URL + '/' + encodeURIComponent(name),
            method: 'PUT',
            data: sourceOfTruth,
            bodyType: 'json',
        })
    }

    static updateName(
        name: string,
        body: IdValueMetadata<string, SourceOfTruthMetadata>,
    ): Promise<RestResult<AgentConversationEntity>> {
        return http().request({
            url: AgentConversationService.SERVICE_URL + '/update/name/' + encodeURIComponent(name),
            method: 'PUT',
            data: body,
            bodyType: 'json',
        })
    }

    static find(): Promise<RestResult<AgentConversationEntity[]>> {
        return http().request({
            url: AgentConversationService.SERVICE_URL,
            method: 'POST',
        })
    }

    static delete(bodies: IdValueMetadata<string, SourceOfTruthMetadata>[]): Promise<RestResult<void>> {
        return http().request({
            url: AgentConversationService.SERVICE_URL,
            method: 'DELETE',
            data: bodies,
            bodyType: 'json',
        })
    }

    static history(
        request: PageRequest,
        conversationId: string,
        sourceOfTruth: SourceOfTruthMetadata,
    ): Promise<RestResult<PageResult<AgentMessageEntity>>> {
        return http().request({
            url: AgentConversationService.HISTORY_URL + '/' + conversationId,
            method: 'POST',
            params: formUrlEncoded(request),
            data: sourceOfTruth,
        })
    }

    static positioningPageNumber(
        conversationId: string,
        messageId: string,
        pageSize: number,
        sourceOfTruth: SourceOfTruthMetadata,
    ): Promise<RestResult<number>> {
        return http().request({
            url: AgentConversationService.MESSAGE_POSITIONING_PAGE_NUMBER_URL + '/' + conversationId + '/' + messageId + '/' + pageSize,
            data: sourceOfTruth,
            method: 'POST',
        })
    }
}
