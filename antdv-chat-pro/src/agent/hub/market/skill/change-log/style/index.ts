import type {CSSInterpolation} from '@antdv-next/cssinjs'
import {genFullSpinStyle, type LoncraStyleToken} from '@loncra/antdv'
import {genStyleHooks} from '../../../../../../_util/genStyleLayer.ts'

export const AGENT_HUB_CHANGELOG_PREFIX = 'loncra-agent-hub-changelog'

function genAgentHubChangelogStyle(token: LoncraStyleToken): CSSInterpolation {
    const {componentCls, antCls, colorBorderSecondary, fontSizeSM, padding, paddingXS, paddingXXS} = token
    return {
        [componentCls]: {
            ...genFullSpinStyle(token),
            '&-collapse': {
                borderTop: `1px solid ${colorBorderSecondary}`,
                borderRadius: 0,
                paddingTop: paddingXS,
                [`${antCls}-collapse-header`]: {
                    padding: 0,
                },
                [`${antCls}-collapse-body`]: {
                    padding: `${padding} 0`,
                },
            },
            '&-content': {
                whiteSpace: 'pre-wrap',
            },
            '&-tab-item': {
                padding: `${paddingXXS} ${paddingXS}`,
            },
            '&-time': {
                fontSize: fontSizeSM,
            },
        },
    }
}

export default genStyleHooks('AgentHubChangelog', genAgentHubChangelogStyle, {order: 4})
