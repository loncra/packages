import {type RestResult, SYSTEM_MODULE_NAME} from '../../commons'
import {http, modulePrefix} from '../../http'
import type {
    AgentChatBasicResponseBody,
    AgentChatRequestBody,
    AgentChatResponseBody,
    AgentResumeRequestBody,
    SourceOfTruthMetadata,
} from '../domain/agent.ts'

export class AgentRuntimeService {
    static get BASE_URL(): string {
        return modulePrefix(SYSTEM_MODULE_NAME.AI_SERVER)
    }

    static get SERVICE_URL(): string {
        return AgentRuntimeService.BASE_URL + '/agent'
    }

    static get STREAM_URL(): string {
        return AgentRuntimeService.SERVICE_URL + '/stream'
    }

    static buildStreamUrl(
        conversationId: string,
        loadHistory: boolean,
    ): string {
        return `${AgentRuntimeService.STREAM_URL}/${conversationId}?loadHistory=${loadHistory}`
    }

    static chat(body: AgentChatRequestBody): Promise<RestResult<AgentChatResponseBody>> {
        return http().request({
            url: AgentRuntimeService.SERVICE_URL,
            method: 'POST',
            data: body,
            bodyType: 'json',
        })
    }

    static resume(body: AgentResumeRequestBody): Promise<RestResult<AgentChatBasicResponseBody>> {
        return http().request({
            url: AgentRuntimeService.SERVICE_URL,
            method: 'PUT',
            data: body,
            bodyType: 'json',
        })
    }

    static interrupt(
        conversationId: string,
        sourceOfTruth: SourceOfTruthMetadata,
    ): Promise<RestResult<AgentChatBasicResponseBody>> {
        return http().request({
            url: AgentRuntimeService.SERVICE_URL + '/' + conversationId,
            method: 'DELETE',
            data: sourceOfTruth,
        })
    }
}
