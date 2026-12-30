import type {CSSObject} from '@antdv-next/cssinjs'
import {type LoncraStyleToken, SPIN_KEYFRAMES} from '@loncra/antdv'
import {genStyleHooks} from '../../../_util/genStyleLayer'

function genFileConversationStyle(token: LoncraStyleToken): CSSObject {
    const {
        componentCls,
        antCls,
        colorBorderSecondary,
        lineWidth,
        lineType,
        paddingXS,
        motionDurationSlow,
    } = token

    return {
        [`${componentCls}-side`]: {
            width: '100%',
            minWidth: 0,
            height: '100%',
            minHeight: 0,
            overflow: 'hidden',
        },
        [`${componentCls}-toolbar`]: {
            width: '100%',
            minWidth: 0,
            flexShrink: 0,
            overflow: 'hidden',
            padding: paddingXS,
            borderBottom: `${lineWidth} ${lineType} ${colorBorderSecondary}`,
        },
        [`${componentCls}-toolbar-title`]: {
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            [`${antCls}-icon`]: {
                flexShrink: 0,
            },
        },
        [`${componentCls}-toolbar-name`]: {
            flex: 1,
            minWidth: 0,
        },
        [`${componentCls}-toolbar-actions`]: {
            flexShrink: 0,
        },
        [`${componentCls}-icon-spin`]: {
            marginBottom: 3,
            animationName: SPIN_KEYFRAMES,
            animationDuration: motionDurationSlow,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
        },
    }
}

export default genStyleHooks('FileConversation', genFileConversationStyle, {order: 4})
