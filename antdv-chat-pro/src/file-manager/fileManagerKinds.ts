import {buildFilePaneContext, type FileViewNode, isTextTooLarge, resolveFilePaneKind} from '../file-view'

export function canEditText(node: FileViewNode, readonly: boolean): boolean {
    if (readonly || node.dir) {
        return false
    }
    const kind = resolveFilePaneKind(buildFilePaneContext(node))
    return kind.id === 'text' && !isTextTooLarge(node.size || 0)
}
