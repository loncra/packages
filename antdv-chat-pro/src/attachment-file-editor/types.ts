import type {FileViewProps} from '../file-view'

export interface AttachmentExtra {
    objectName: string
    etag?: string
    userMetadata?: Record<string, string>
}

export interface AttachmentFileEditorProps {
    bucket: string
    path: string
    readonly?: boolean
    name?: string
    height?: string | number
    maxHeight?: string | number
    treePanel?: FileViewProps['treePanel']
    getIcon?: FileViewProps['getIcon']
    prefixCls?: string
    rootClass?: string
    classes?: FileViewProps['classes']
    styles?: FileViewProps['styles']
}
