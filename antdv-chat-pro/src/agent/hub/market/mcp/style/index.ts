import {type CSSInterpolation, unit} from '@antdv-next/cssinjs'
import {type LoncraStyleToken} from '@loncra/antdv'
import {genStyleHooks} from "../../../../../_util/genStyleLayer.ts";

export const AGENT_HUB_MARKET_MCP_PREFIX = 'loncra-agent-hub-market-mcp'

function genAgentHubMarketMcpStyle(token: LoncraStyleToken): CSSInterpolation {
    const {componentCls, sizeXL, screenSMMin} = token
    return {
        [`${componentCls}-workspace-popover-content`]: {
            width: `min(${unit(screenSMMin)}, calc(100vw - ${unit(sizeXL)}))`,
        }
    }
}

export default genStyleHooks('AgentHubMarketMcp', genAgentHubMarketMcpStyle, {order: 4})
