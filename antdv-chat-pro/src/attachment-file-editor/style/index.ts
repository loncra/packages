import type {CSSInterpolation} from '@antdv-next/cssinjs'
import type {LoncraStyleToken} from '@loncra/antdv'
import {genStyleHooks} from '../../_util/genStyleLayer'

function genAttachmentFileEditorStyle(token: LoncraStyleToken): CSSInterpolation {
    const {componentCls} = token
    return {
        [componentCls]: {
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
            minHeight: 0,
        },
        [`${componentCls}-view`]: {
            flex: 'auto',
            minWidth: 0,
            minHeight: 0,
            width: '100%',
        },
    }
}

export default genStyleHooks('AttachmentFileEditor', genAttachmentFileEditorStyle, {order: 4})
