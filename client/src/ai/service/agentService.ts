import {
    formUrlEncoded,
    type IdValueMetadata,
    type PageRequest,
    type PageResult,
    type RestResult,
    SYSTEM_MODULE_NAME,
} from '../../commons'
import {http, modulePrefix} from '../../http'
import type {
    AgentChatBasicResponseBody,
    AgentChatRequestBody,
    AgentChatResponseBody,
    AgentConversationEntity,
    AgentMessageEntity,
    AgentQuestionnaireRequestBody,
    AgentResumeRequestBody,
    SourceOfTruthMetadata,
} from '../domain/agent.ts'

export class AgentService {
    static get BASE_URL(): string {
        return modulePrefix(SYSTEM_MODULE_NAME.AI_SERVER)
    }

    static get CONVERSATION_URL(): string {
        return AgentService.BASE_URL + '/agent/conversation'
    }

    static get MESSAGE_URL(): string {
        return AgentService.CONVERSATION_URL + '/message'
    }

    static get CHAT_URL(): string {
        return AgentService.BASE_URL + '/agent'
    }

    static get STREAM_URL(): string {
        return AgentService.CHAT_URL + '/stream'
    }

    static buildStreamUrl(
        conversationId: string,
        loadHistory: boolean
    ): string {
        return `${AgentService.STREAM_URL}/${conversationId}?loadHistory=${loadHistory}`
    }

    static get HISTORY_URL(): string {
        return AgentService.MESSAGE_URL + '/history'
    }

    static get MESSAGE_POSITIONING_PAGE_NUMBER_URL(): string {
        return AgentService.MESSAGE_URL + '/positioning/page/number'
    }

    static findConversations(): Promise<RestResult<AgentConversationEntity[]>> {
        return http().request({
            url: AgentService.CONVERSATION_URL,
            method: 'POST',
        })
    }

    static findWorkspaces(): Promise<RestResult<AgentConversationEntity[]>> {
        return http().request({
            url: AgentService.BASE_URL + '/agent/workspace',
            method: 'POST',
        })
    }

    static deleteConversation(bodies: IdValueMetadata<string, SourceOfTruthMetadata>[]): Promise<RestResult<void>> {
        return http().request({
            url: AgentService.CONVERSATION_URL,
            method: 'DELETE',
            data: bodies,
            bodyType: 'json',
        })
    }

    static saveConversation(
        entity: AgentConversationEntity,
    ): Promise<RestResult<string>> {
        return http().request({
            url: AgentService.CONVERSATION_URL/* + "/" + channel*/,
            method: 'PUT',
            data: entity,
            bodyType: 'json'
        })
    }

    static histories(
        request: PageRequest,
        conversationId: string,
        sourceOfTruth:SourceOfTruthMetadata,
    ): Promise<RestResult<PageResult<AgentMessageEntity>>> {
        return http().request({
            url: AgentService.HISTORY_URL + '/' + conversationId,
            method: 'POST',
            params: formUrlEncoded(request),
            data: sourceOfTruth
        })
    }

    static positioningMessagePageNumber(
        conversationId: string,
        messageId: string,
        size: number,
        sourceOfTruth:SourceOfTruthMetadata,
    ): Promise<RestResult<number>> {
        return http().request({
            url: AgentService.MESSAGE_POSITIONING_PAGE_NUMBER_URL + '/' + conversationId + '/' + messageId + '/' + size,
            data:sourceOfTruth,
            method: 'POST',
        })
    }

    static chat(body: AgentChatRequestBody): Promise<RestResult<AgentChatResponseBody>> {
        return http().request({
            url: AgentService.CHAT_URL,
            method: 'POST',
            data: body,
            bodyType: 'json',
        })
    }

    static resume(body: AgentResumeRequestBody): Promise<RestResult<AgentChatBasicResponseBody>> {
        return http().request({
            url: AgentService.CHAT_URL,
            method: 'PUT',
            data: body,
            bodyType: 'json',
        })
    }

    static questionnaire(body: AgentQuestionnaireRequestBody): Promise<RestResult<AgentChatBasicResponseBody>> {
        return http().request({
            url: AgentService.CHAT_URL + '/questionnaire',
            method: 'POST',
            data: body,
            bodyType: 'json',
        })
    }

    static interrupt(conversationId: string, sourceOfTruth:SourceOfTruthMetadata): Promise<RestResult<AgentChatBasicResponseBody>> {
        return http().request({
            url: AgentService.CHAT_URL + '/' + conversationId,
            method: 'DELETE',
            data: sourceOfTruth,
        })
    }
}
