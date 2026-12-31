import type {AgentHubPluginComponent} from "./hub/types.ts";
import {AI_SERVER_PLUGIN_TYPE} from "@loncra/client";
import {PLUGIN_TYPE_ICONS} from "./hub/constants.ts";
import McpMarket from "./hub/market/mcp/McpMarket.tsx";
import {h} from "vue";
import McpCatalogExtras from "./hub/market/mcp/McpCatalogExtras.tsx";
import SkillMarket from "./hub/market/skill/SkillMarket.tsx";
import SkillCatalogExtras from "./hub/market/skill/SkillCatalogExtras.tsx";

export const PLUGIN_TRIGGER = '/'

export const FILE_TRIGGER = '@'

export const AGENT_CHAT_PANE = {CHAT: 'chat', HUB: 'hub'} as const

export type AgentChatPane = (typeof AGENT_CHAT_PANE)[keyof typeof AGENT_CHAT_PANE]

export const AGENT_CHAT_SIDE_SIZE = {
    DEFAULT: '17%',
    MIN: '15%',
    MAX: '20%',
} as const

export const AGENT_CHAT_FILES_SIZE = {
    DEFAULT: '30%',
    MIN: '30%',
    MAX: '40%',
} as const

export const DEFAULT_PLUGINS: AgentHubPluginComponent[] = [
    {
        kind: AI_SERVER_PLUGIN_TYPE.MCP,
        icon: PLUGIN_TYPE_ICONS[AI_SERVER_PLUGIN_TYPE.MCP],
        component: McpMarket,
        catalogExtras:(ctx )=> h(McpCatalogExtras, {ctx})
    },
    {
        kind: AI_SERVER_PLUGIN_TYPE.SKILL,
        icon: PLUGIN_TYPE_ICONS[AI_SERVER_PLUGIN_TYPE.SKILL],
        component: SkillMarket,
        catalogExtras:(ctx)=> h(SkillCatalogExtras, {ctx})
    }
]