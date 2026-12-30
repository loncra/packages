import {reactive, ref, type Ref} from 'vue'
import type {UploadChangeParam} from 'antdv-next'
import type {FileViewExpose, FileViewNode} from '../file-view'
import {validateFileOrFolderName} from '../_util/fileName'
import type {FileManagerLocale} from '../locale'
import type {FileManagerNode, FileManagerSource, FileManagerTextEntry} from './types'

function collectUploadFiles(info: UploadChangeParam): File[] {
    const files: File[] = []
    for (const item of info.fileList) {
        if (item.originFileObj) {
            files.push(item.originFileObj)
        }
    }
    return files
}

function collectNodeIds(node: FileViewNode, ids: Set<string>) {
    ids.add(node.id)
    for (const child of node.children || []) {
        collectNodeIds(child, ids)
    }
}

export function useFileManager(options: {
    source: () => FileManagerSource
    locale: () => FileManagerLocale
    message: {
        error: (content: string) => void
        warning: (content: string) => void
        success: (content: string) => void
    }
    confirm: (options: { title: string; content: string; onOk: () => void }) => void
    decide: (content: string) => Promise<boolean>
    view: Ref<FileViewExpose | undefined>
}) {
    const entries = reactive<Record<string, FileManagerTextEntry>>({})
    const fileUploadTrigger = ref<HTMLElement>()
    const dirUploadTrigger = ref<HTMLElement>()
    const uploadTarget = ref<FileManagerNode>()
    const session = ref(0)
    const loading = ref(false)

    function openUpload(directory: boolean, item?: FileManagerNode) {
        const trigger = directory ? dirUploadTrigger.value : fileUploadTrigger.value
        if ((item && !item.dir) || !trigger) {
            return
        }
        uploadTarget.value = item
        trigger.click()
    }

    async function onUploadChange(info: UploadChangeParam) {
        const target = uploadTarget.value
        const files = collectUploadFiles(info)
        if ((target && !target.dir) || files.length === 0 || loading.value) {
            return
        }
        loading.value = true
        try {
            await options.source().upload(target ?? null, files)
            await options.view.value?.reload(target ?? null)
        } catch (error) {
            options.message.error(error instanceof Error ? error.message : String(error))
        } finally {
            loading.value = false
            uploadTarget.value = undefined
            session.value += 1
        }
    }

    function beginRename(node: FileManagerNode) {
        node.editing = true
        node.editName = node.name
    }

    function cancelRename(node: FileManagerNode) {
        node.editing = false
    }

    async function commitRename(node: FileManagerNode) {
        const name = node.editName?.trim() ?? ''
        const error = validateFileOrFolderName(name, options.locale())
        if (error) {
            options.message.warning(error)
            return
        }
        try {
            await options.source().rename(node, name)
            node.name = name
            node.editing = false
        } catch (error) {
            options.message.error(error instanceof Error ? error.message : String(error))
        }
    }

    function removeNode(node: FileManagerNode) {
        options.confirm({
            title: options.locale().deleteConfirmTitle,
            content: options.locale().deleteConfirmSingle,
            onOk: () => {
                const ids = new Set<string>()
                collectNodeIds(node, ids)
                void options.source().remove(node).then(async () => {
                    options.message.success(options.locale().deleteSuccess)
                    await options.view.value?.reload(null)
                    options.view.value?.closeTabs((item) => ids.has(item.id))
                }).catch((error: unknown) => {
                    options.message.error(error instanceof Error ? error.message : String(error))
                })
            },
        })
    }

    function register(id: string, entry: FileManagerTextEntry | undefined) {
        if (entry) {
            entries[id] = entry
        } else {
            delete entries[id]
        }
    }

    function dirty(node: FileViewNode) {
        return entries[node.id]?.dirty === true
    }

    function confirmClose(node: FileViewNode) {
        if (!entries[node.id]?.dirty) {
            return Promise.resolve(true)
        }
        return options.decide(options.locale().discardConfirm)
    }

    function hasDirty() {
        return Object.values(entries).some((entry) => entry.dirty)
    }

    function confirmDiscard() {
        if (!hasDirty()) {
            return Promise.resolve(true)
        }
        return options.decide(options.locale().discardConfirm)
    }

    function download(node: FileViewNode) {
        void Promise.resolve(options.source().download(node)).catch((error: unknown) => {
            options.message.error(error instanceof Error ? error.message : String(error))
        })
    }

    return {
        entries,
        fileUploadTrigger,
        dirUploadTrigger,
        session,
        openUpload,
        onUploadChange,
        beginRename,
        cancelRename,
        commitRename,
        removeNode,
        register,
        dirty,
        confirmClose,
        hasDirty,
        confirmDiscard,
        download,
    }
}
