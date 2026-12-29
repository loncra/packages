import {type RestResult, SYSTEM_MODULE_NAME} from '../../commons'
import {http, modulePrefix} from '../../http'
import type {AgentChatBasicResponseBody, AgentQuestionnaireRequestBody,} from '../domain/agent.ts'

export class AgentClarifyService {
    static get BASE_URL(): string {
        return modulePrefix(SYSTEM_MODULE_NAME.AI_SERVER)
    }

    static get SERVICE_URL(): string {
        return AgentClarifyService.BASE_URL + '/agent/clarify'
    }

    static questionnaire(
        body: AgentQuestionnaireRequestBody,
    ): Promise<RestResult<AgentChatBasicResponseBody>> {
        return http().request({
            url: AgentClarifyService.SERVICE_URL,
            method: 'POST',
            data: body,
            bodyType: 'json',
        })
    }
}
