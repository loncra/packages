import type {CSSInterpolation} from '@antdv-next/cssinjs'
import type {LoncraStyleToken} from '@loncra/antdv'
import {genStyleHooks} from '../../../_util/genStyleLayer'

function genWorkspaceFileEditorStyle(token: LoncraStyleToken): CSSInterpolation {
    const {componentCls} = token
    return {
        [componentCls]: {
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
            minHeight: 0
        },
        [`${componentCls}-view`]: {
            flex: 'auto',
            minWidth: 0,
            minHeight: 0,
            width: '100%',
            '.loncra-file-view-splitter': {
                borderRadius: 0,
                border: 'none',
            },
        },
    }
}

export default genStyleHooks('WorkspaceFileEditor', genWorkspaceFileEditorStyle, {order: 4})
