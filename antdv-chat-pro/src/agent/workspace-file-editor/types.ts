import type {VNodeChild} from 'vue'
import type {SourceOfTruthMetadata} from '@loncra/client/ai'
import type {FileViewNode} from '../../file-view'
import type {FileManagerExpose} from '../../file-manager'

export interface WorkspaceFileExtra {
    path: string
}

export interface WorkspaceFileEditorProps {
    workspaceId: string
    sourceOfTruth: SourceOfTruthMetadata
    name?: string
    height?: string | number
    fallback?: (node: FileViewNode) => VNodeChild
}

export type WorkspaceFileEditorExpose = FileManagerExpose
