import type {ToolCallPluginComponent} from "./types.ts";
import AgentTavilySearchToolContent from "./contents/AgentTavilySearchToolContent.tsx";
import AgentTavilyExtractToolContent from "./contents/AgentTavilyExtractToolContent.tsx";
import AgentTavilyMapToolContent from "./contents/AgentTavilyMapToolContent.tsx";
import AgentNormalizeCliToolContent from "./contents/AgentNormalizeCliToolContent.tsx";
import AgentListFileToolContent from "./contents/AgentListFileToolContent.tsx";
import AgentClarifyAskToolContent from "./contents/AgentClarifyAskToolContent.tsx";

export function parseJsonObject(json: string): Record<string, unknown> | undefined {
    try {
        const value = JSON.parse(json) as unknown
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            return undefined
        }
        return value as Record<string, unknown>
    } catch {
        return undefined
    }
}

export const DEFAULT_PLUGIN:ToolCallPluginComponent[] = [{
    kind: 'tavily_search',
    component: AgentTavilySearchToolContent,
    localeKey: 'webSearch'
},{
    kind:'tavily_extract',
    component:AgentTavilyExtractToolContent,
    localeKey:'webExtract'
},{
    kind:'tavily_map',
    component:AgentTavilyMapToolContent,
    localeKey:'webMap'
},{
    kind:'reset_equipped_tools',
    localeKey:'activeTool'
},{
    kind:'execute',
    component:AgentNormalizeCliToolContent,
    localeKey:'executeTerminal'
},{
    kind:'list_files',
    component:AgentListFileToolContent,
    localeKey:'listFiles'
},{
    kind:'read_file',
    localeKey:'readFile'
},{
    kind:'clarify_ask',
    independent:true,
    component: AgentClarifyAskToolContent,
    /*localeKey:'clarifyAsk'*/
}]