import {buildFilePaneContext, type FileViewNode, resolveFilePaneKind} from '../file-view'

export function canEditText(node: FileViewNode, readonly: boolean): boolean {
    if (readonly || node.dir) {
        return false
    }
    return resolveFilePaneKind(buildFilePaneContext(node)).id === 'text'
}
