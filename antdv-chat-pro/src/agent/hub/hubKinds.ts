import type {Component} from 'vue'
import {PLUGIN_TYPE_FALLBACK_ICON, PLUGIN_TYPE_ICONS} from './constants'

type PluginTargetType = keyof typeof PLUGIN_TYPE_ICONS

export function pluginTypeIcon(targetType: string): Component {
    return PLUGIN_TYPE_ICONS[targetType as PluginTargetType] ?? PLUGIN_TYPE_FALLBACK_ICON
}
