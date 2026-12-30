import {h} from 'vue'
import {type MenuItemType} from 'antdv-next'
import {DeleteOutlined, FileAddOutlined, FolderAddOutlined, FormOutlined} from '@antdv-next/icons'
import type {ResolvedAction} from '@loncra/antdv-pro'
import type {FileViewNode, FileViewSlots} from '../file-view'
import type {FileManagerLocale} from '../locale'
import FileManagerRenameTitle from './FileManagerRenameTitle'
import FileManagerSaveButton from './FileManagerSaveButton'
import FileManagerTextPane from './FileManagerTextPane'
import {canEditText} from './fileManagerKinds'
import type {FileManagerNode, FileManagerSource} from './types'
import type {useFileManager} from './useFileManager'

type WriteApi = ReturnType<typeof useFileManager>

export function fileManagerToolbar(
    locale: FileManagerLocale,
    write: WriteApi,
    readonly: boolean,
): ResolvedAction[] | undefined {
    if (readonly) {
        return undefined
    }
    return [
        {
            id: 'uploadFile',
            label: locale.uploadFile,
            icon: h(FileAddOutlined),
            disabled: false,
            run: () => write.openUpload(false),
        },
        {
            id: 'uploadDirectory',
            label: locale.uploadDirectory,
            icon: h(FolderAddOutlined),
            disabled: false,
            run: () => write.openUpload(true),
        },
    ]
}

export function fileManagerMenus(
    locale: FileManagerLocale,
    write: WriteApi,
    readonly: boolean,
) {
    if (readonly) {
        return undefined
    }
    return (node: FileViewNode): MenuItemType[] => {
        const current = node as FileManagerNode
        const items: MenuItemType[] = []
        if (current.dir) {
            items.push(
                {
                    key: 'uploadFile',
                    label: locale.uploadFile,
                    icon: () => h(FileAddOutlined),
                    onClick: () => write.openUpload(false, current),
                },
                {
                    key: 'uploadDirectory',
                    label: locale.uploadDirectory,
                    icon: () => h(FolderAddOutlined),
                    onClick: () => write.openUpload(true, current),
                },
            )
        }
        items.push(
            {
                key: 'rename',
                label: locale.rename,
                icon: () => h(FormOutlined),
                onClick: () => write.beginRename(current),
            },
            {type: 'divider', key: `${current.id}-divider`} as MenuItemType,
            {
                key: 'delete',
                label: locale.delete,
                danger: true,
                icon: () => h(DeleteOutlined),
                onClick: () => write.removeNode(current),
            },
        )
        return items
    }
}

export function fileManagerSlots(options: {
    locale: FileManagerLocale
    write: WriteApi
    source: FileManagerSource
    prefixCls: string
    hashId?: string
    cssVarCls?: string
    readonly: boolean
    fallback?: FileViewSlots['fallback']
}): FileViewSlots {
    const fallback = options.fallback
        ? ({node}: { node: FileViewNode }) => options.fallback?.({node})
        : undefined
    if (options.readonly) {
        return {fallback}
    }
    const {locale, write, source, prefixCls, hashId, cssVarCls} = options
    return {
        fallback,
        title: ({node}) => {
            const current = node as FileManagerNode
            if (!current.editing) {
                return null
            }
            return (
                <FileManagerRenameTitle
                    node={current}
                    onCommit={write.commitRename}
                    onCancel={write.cancelRename}
                />
            )
        },
        tabExtra: ({node}) => {
            const entry = write.entries[node.id]
            if (!entry?.dirty) {
                return null
            }
            return <FileManagerSaveButton entry={entry} label={locale.save}/>
        },
        pane: ({node}) => {
            if (!canEditText(node, false)) {
                return null
            }
            return (
                <FileManagerTextPane
                    node={node as FileManagerNode}
                    source={source}
                    prefixCls={prefixCls}
                    hashId={hashId}
                    cssVarCls={cssVarCls}
                    register={write.register}
                />
            )
        },
    }
}
