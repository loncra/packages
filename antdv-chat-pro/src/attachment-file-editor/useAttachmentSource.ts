import type {UploadFile} from 'antdv-next'
import type {ObjectItemInfo} from '@loncra/client/resource'
import {AttachmentService} from '@loncra/client/resource'
import {isBusinessSuccess} from '@loncra/client/commons'
import {resolveDisplayName, uploadFile} from '@loncra/antdv-pro'
import type {FileViewNode} from '../file-view'
import type {FileManagerNode, FileManagerSource} from '../file-manager'
import type {AttachmentExtra} from './types'

export function readExtra(node: FileViewNode): AttachmentExtra {
    const extra = node.extra as AttachmentExtra | undefined
    if (!extra?.objectName) {
        throw new Error('缺少对象名')
    }
    return extra
}

function lastSegment(value: string): string {
    const trimmed = value.replace(/\/+$/, '')
    const slash = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
    return (slash >= 0 ? trimmed.slice(slash + 1) : trimmed).trim()
}

function toNode(item: ObjectItemInfo, replacePath: string): FileManagerNode {
    const userMetadata = {...(item.userMetadata || {})}
    if (item.dir) {
        const relative = item.objectName.replaceAll(replacePath, '').replaceAll('/', '').trim()
        if (relative) {
            userMetadata['X-Amz-Meta-Original-Filename'] = relative
        } else {
            delete userMetadata['X-Amz-Meta-Original-Filename']
        }
    }
    const name = resolveDisplayName({...item, userMetadata}).trim()
        || lastSegment(item.objectName)
        || lastSegment(item.id)
    return {
        id: item.id || item.objectName,
        name,
        dir: item.dir,
        size: item.size,
        mime: (item.userMetadata?.['Content-Type'] || '').toLowerCase(),
        extra: {
            objectName: item.objectName,
            etag: item.etag,
            userMetadata,
        },
    }
}

export function createAttachmentSource(
    bucket: () => string,
    path: () => string,
): FileManagerSource {
    return {
        async list(parent) {
            const prefix = parent ? readExtra(parent).objectName : path()
            const result = await AttachmentService.findAttachment(bucket(), prefix)
            return (result.data || []).map((item) => toNode(item, prefix))
        },
        async open(node) {
            return {type: 'url', url: AttachmentService.query(bucket(), readExtra(node).objectName)}
        },
        async save(node, content) {
            const filename = node.name
            const file = new File([content], filename, {type: 'text/plain'})
            const objectName = readExtra(node).objectName
            const slash = objectName.lastIndexOf('/')
            const prefix = slash >= 0 ? objectName.slice(0, slash + 1) : ''
            await uploadFile(
                {uid: node.id, name: filename, originFileObj: file, size: file.size} as UploadFile,
                bucket(),
                {postFilename: 'file', promiseLimit: 1, param: {prefix, randomName: false}},
            )
        },
        async upload(target, files) {
            const prefix = target ? readExtra(target).objectName : path()
            await Promise.all(files.map((file) => uploadFile(
                {uid: file.name, name: file.name, originFileObj: file, size: file.size} as UploadFile,
                bucket(),
                {postFilename: 'file', promiseLimit: 3, param: {prefix, randomName: false}},
            )))
        },
        async rename(node, name) {
            const extra = readExtra(node)
            const splits = extra.objectName.split('/')
            splits[splits.length - 1] = name
            const result = await AttachmentService.moveAttachment({
                source: {bucketName: bucket(), objectName: extra.objectName},
                target: {bucketName: bucket(), objectName: splits.join('/')},
            })
            if (!isBusinessSuccess(result) || !result.data) {
                throw new Error(result.message || 'rename failed')
            }
            node.extra = {
                ...extra,
                objectName: splits.join('/'),
                etag: result.data.etag,
                userMetadata: {
                    ...(extra.userMetadata || {}),
                    ...(node.dir ? {'X-Amz-Meta-Original-Filename': name} : {}),
                },
            }
        },
        async remove(node) {
            const result = await AttachmentService.removeAttachment([
                {bucketName: bucket(), objectName: readExtra(node).objectName},
            ])
            if (!isBusinessSuccess(result)) {
                throw new Error(result.message || 'remove failed')
            }
        },
        download(node) {
            AttachmentService.download(bucket(), readExtra(node).objectName)
        },
    }
}
