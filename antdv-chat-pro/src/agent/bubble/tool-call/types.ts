/*export type ToolContentKind = 'search' | 'extract' | 'markdown'*/

import type {Component} from "vue";
import type {SourcesItem} from "@antdv-next/x/dist/sources/interface";
import type {AgentBubbleToolCallLocale} from "../../../locale";

/*export interface TavilySearchSourceItem {
    title: string
    content: string
    favicon: string
    url: string
}*/

export interface TavilySearchSourceConfig {
    title?: string
    status?: unknown
    items: SourcesItem[]
}

export interface TavilyExtractItem {
    url: string
    title: string
    raw_content?: string
}

export interface ListFileItem {
    type: string
    name: string
    byte?: number
}

export interface ToolCallPluginComponent {
    kind: string
    independent?: boolean
    localeKey?: keyof AgentBubbleToolCallLocale
    icon?: Component
    component?: Component,
}
