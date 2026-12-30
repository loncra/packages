import {type IdValueMetadata, type RestResult, SYSTEM_MODULE_NAME} from '../../commons'
import {http, modulePrefix} from '../../http'
import type {
    AgentWorkspaceContent,
    AgentWorkspaceNode,
    AgentWorkspacePathBody,
    AgentWorkspaceRenameBody,
    SourceOfTruthMetadata,
} from '../domain/agent.ts'

export class AgentWorkspaceService {
    static get BASE_URL(): string {
        return modulePrefix(SYSTEM_MODULE_NAME.AI_SERVER)
    }

    static get SERVICE_URL(): string {
        return AgentWorkspaceService.BASE_URL + '/agent/workspace'
    }

    static list(body: AgentWorkspacePathBody): Promise<RestResult<AgentWorkspaceNode[]>> {
        return http().request({
            url: AgentWorkspaceService.SERVICE_URL + '/list',
            method: 'POST',
            data: body,
            bodyType: 'json',
        })
    }

    static upload(
        sourceOfTruth: IdValueMetadata<string, SourceOfTruthMetadata>,
        path: string | undefined,
        files: File[],
    ): Promise<RestResult<void>> {
        const formData = new FormData()
        formData.append('sourceOfTruth', JSON.stringify({id: sourceOfTruth.id, value: sourceOfTruth.value}))
        if (path !== undefined) {
            formData.append('path', path)
        }
        for (const file of files) {
            formData.append('files', file)
        }
        return http().request({
            url: AgentWorkspaceService.SERVICE_URL + '/upload',
            method: 'POST',
            data: formData,
            bodyType: 'formData',
        })
    }

    static rename(body: AgentWorkspaceRenameBody): Promise<RestResult<void>> {
        return http().request({
            url: AgentWorkspaceService.SERVICE_URL,
            method: 'PUT',
            data: body,
            bodyType: 'json',
        })
    }

    static delete(body: AgentWorkspacePathBody): Promise<RestResult<void>> {
        return http().request({
            url: AgentWorkspaceService.SERVICE_URL,
            method: 'DELETE',
            data: body,
            bodyType: 'json',
        })
    }

    static download(body: AgentWorkspacePathBody): Promise<RestResult<AgentWorkspaceContent>> {
        return http().request({
            url: AgentWorkspaceService.SERVICE_URL + '/download',
            method: 'POST',
            data: body,
            bodyType: 'json',
        })
    }
}
