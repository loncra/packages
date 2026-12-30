import type {RestResult} from '@loncra/client/commons'
import {isBusinessSuccess} from '@loncra/client/commons'
import type {AgentWorkspaceContent, AgentWorkspaceNode, SourceOfTruthMetadata} from '@loncra/client/ai'
import {AgentWorkspaceService} from '@loncra/client/ai'
import type {FileViewNode} from '../../file-view'
import type {FileManagerNode, FileManagerSource} from '../../file-manager'
import type {WorkspaceFileExtra} from './types'

function identity(workspaceId: string, sourceOfTruth: SourceOfTruthMetadata) {
    return {id: workspaceId, value: sourceOfTruth}
}

function assertSuccess<T>(result: RestResult<T>): T | undefined {
    if (!isBusinessSuccess(result)) {
        throw new Error(result.message)
    }
    return result.data
}

function requireData<T>(result: RestResult<T>): T {
    const data = assertSuccess(result)
    if (data === undefined) {
        throw new Error(result.message)
    }
    return data
}

function readExtra(node: FileViewNode): WorkspaceFileExtra {
    const extra = node.extra as WorkspaceFileExtra | undefined
    if (extra?.path == null) {
        throw new Error(node.name)
    }
    return extra
}

function toNode(item: AgentWorkspaceNode): FileManagerNode {
    return {
        id: item.path,
        name: item.name,
        dir: item.dir,
        size: item.size,
        extra: {path: item.path},
    }
}

function toBlob(content: AgentWorkspaceContent): Blob {
    if (content.encoding.toLowerCase() === 'base64') {
        const binary = atob(content.content)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i)
        }
        return new Blob([bytes])
    }
    return new Blob([content.content])
}

function triggerDownload(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    URL.revokeObjectURL(url)
}

function stripTrailingSlashes(path: string): string {
    return path.replace(/\/+$/, '')
}

function parentPath(path: string): string | undefined {
    const currentPath = stripTrailingSlashes(path)
    const slash = currentPath.lastIndexOf('/')
    if (slash < 0) {
        return undefined
    }
    const parent = currentPath.slice(0, slash)
    return parent === '' ? undefined : parent
}

function renamedPath(path: string, name: string): string {
    const slash = path.lastIndexOf('/')
    return slash >= 0 ? path.slice(0, slash + 1) + name : name
}

function rewritePathPrefix(path: string, oldPrefix: string, newPrefix: string): string {
    if (path === oldPrefix || path.startsWith(`${oldPrefix}/`)) {
        return newPrefix + path.slice(oldPrefix.length)
    }
    return path
}

function rewriteLoadedDescendantPaths(node: FileViewNode, oldPrefix: string, newPrefix: string) {
    if (node.children === undefined) {
        return
    }
    for (const child of node.children) {
        const extra = readExtra(child)
        child.extra = {path: rewritePathPrefix(extra.path, oldPrefix, newPrefix)}
        rewriteLoadedDescendantPaths(child, oldPrefix, newPrefix)
    }
}

export function createWorkspaceFileSource(
    workspaceId: () => string,
    sourceOfTruth: () => SourceOfTruthMetadata,
): FileManagerSource {
    const current = () => identity(workspaceId(), sourceOfTruth())
    return {
        async list(parent) {
            const path = parent ? readExtra(parent).path : ''
            const result = await AgentWorkspaceService.list({
                sourceOfTruth: current(),
                path,
            })
            return (assertSuccess(result) || []).map(toNode)
        },
        async open(node) {
            const result = await AgentWorkspaceService.download({
                sourceOfTruth: current(),
                path: readExtra(node).path,
            })
            return {type: 'blob', blob: toBlob(requireData(result))}
        },
        async save(node, content) {
            const file = new File([content], node.name)
            const result = await AgentWorkspaceService.upload(current(), parentPath(readExtra(node).path), [file])
            assertSuccess(result)
        },
        async upload(target, files) {
            const path = target ? readExtra(target).path : undefined
            const result = await AgentWorkspaceService.upload(current(), path, files)
            assertSuccess(result)
        },
        async rename(node, name) {
            const extra = readExtra(node)
            const result = await AgentWorkspaceService.rename({
                sourceOfTruth: current(),
                path: extra.path,
                name,
            })
            assertSuccess(result)
            const currentPath = stripTrailingSlashes(extra.path)
            const nextPath = renamedPath(currentPath, name)
            node.extra = {path: nextPath}
            if (node.dir) {
                rewriteLoadedDescendantPaths(node, currentPath, nextPath)
            }
        },
        async remove(node) {
            const result = await AgentWorkspaceService.delete({
                sourceOfTruth: current(),
                path: readExtra(node).path,
            })
            assertSuccess(result)
        },
        async download(node) {
            const result = await AgentWorkspaceService.download({
                sourceOfTruth: current(),
                path: readExtra(node).path,
            })
            triggerDownload(toBlob(requireData(result)), node.name)
        },
    }
}
