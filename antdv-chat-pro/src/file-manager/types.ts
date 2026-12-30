import type {UploadChangeParam} from 'antdv-next'
import type {FileViewClasses, FileViewNode, FileViewProps, FileViewSource, FileViewStyles} from '../file-view'

export interface FileManagerSource extends FileViewSource {
    save(node: FileViewNode, content: string): Promise<void>
    upload(target: FileViewNode | null, files: File[]): Promise<void>
    rename(node: FileViewNode, name: string): Promise<void>
    remove(node: FileViewNode): Promise<void>
    download(node: FileViewNode): Promise<void> | void
}

export interface FileManagerNode extends FileViewNode {
    editing?: boolean
    editName?: string
    children?: FileManagerNode[]
}

export interface FileManagerProps {
    source: FileManagerSource
    readonly?: boolean
    name?: string
    height?: string | number
    maxHeight?: string | number
    treePanel?: FileViewProps['treePanel']
    getIcon?: FileViewProps['getIcon']
    prefixCls?: string
    rootClass?: string
    classes?: FileViewClasses
    styles?: FileViewStyles
}

export interface FileManagerTextEntry {
    dirty: boolean
    save: () => Promise<void>
}

export interface FileManagerExpose {
    hasDirty(): boolean
    confirmDiscard(): Promise<boolean>
    reload(): Promise<void>
}

export interface FileManagerRenameTitleProps {
    node: FileManagerNode
    onCommit: (node: FileManagerNode) => void
    onCancel: (node: FileManagerNode) => void
}

export interface FileManagerSaveButtonProps {
    entry: FileManagerTextEntry
    label: string
}

export interface FileManagerTextPaneProps {
    node: FileManagerNode
    source: FileManagerSource
    prefixCls: string
    hashId?: string
    cssVarCls?: string
    register: (id: string, entry: FileManagerTextEntry | undefined) => void
}

export interface FileManagerUploadsProps {
    prefixCls: string
    hashId?: string
    cssVarCls?: string
    session: number
    onFileTrigger: (el: HTMLElement | null) => void
    onDirTrigger: (el: HTMLElement | null) => void
    onUploadChange: (info: UploadChangeParam) => void
}
