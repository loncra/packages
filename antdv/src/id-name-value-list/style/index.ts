import type {CSSInterpolation} from '@antdv-next/cssinjs'
import {type LoncraStyleToken} from '@loncra/antdv'
import {genStyleHooks} from "../../_util/genStyleLayer.ts";
import {genToneColorStyle} from "../../_util/style/fragments.ts";

export const ID_NAME_VALUE_LIST_PREFIX = 'loncra-id-name-value-list'

function genIdNameValueListStyle(token: LoncraStyleToken): CSSInterpolation {
    const {componentCls, antCls} = token
    return {
        [componentCls]: {
            ...genToneColorStyle(token),
        },
        /*[`${componentCls}-main`]: {
            flex: 1,
            minWidth: 0,
        },*/
        [`${componentCls}-checkbox`]: {
            display: 'inline-flex',
            flexShrink: 0,
            flex: 1,
            minWidth: 0,
            [`& > span:last-child`]: {
                flex: 1,
                minWidth: 0,
                display: 'flex',
                alignItems: 'center',
            },
        },
        [`${componentCls}-label`]: {
            flex: 1,
            minWidth: 0,
            [`${antCls}-typography`]: {
                flex: 1,
                minWidth: 0,
            },
        },
    }
}

export default genStyleHooks('IdNameValueList', genIdNameValueListStyle, {order: 1})
