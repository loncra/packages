import type {Component} from 'vue'
import type {BadgeProps} from 'antdv-next'
import {getEnumValue, type NameValueEnumMetadata} from '@loncra/client/commons'
import {AI_SERVER_PLUGIN_INSTALL_STATUS} from '@loncra/client/ai'
import {PLUGIN_TYPE_FALLBACK_ICON, PLUGIN_TYPE_ICONS} from './constants'

type PluginTargetType = keyof typeof PLUGIN_TYPE_ICONS

export function pluginTypeIcon(targetType: string): Component {
    return PLUGIN_TYPE_ICONS[targetType as PluginTargetType] ?? PLUGIN_TYPE_FALLBACK_ICON
}

const PLUGIN_INSTALL_STATUS_META: Record<number, {badge: BadgeProps['status']; severity: number}> = {
    [AI_SERVER_PLUGIN_INSTALL_STATUS.PENDING]: {badge: 'processing', severity: 0},
    [AI_SERVER_PLUGIN_INSTALL_STATUS.ACTIVATED]: {badge: 'success', severity: 0},
    [AI_SERVER_PLUGIN_INSTALL_STATUS.DISABLED]: {badge: 'default', severity: 1},
    [AI_SERVER_PLUGIN_INSTALL_STATUS.FAILURE]: {badge: 'error', severity: 2},
}

function statusMetaOf(status: NameValueEnumMetadata<number> | number | undefined) {
    const value = getEnumValue(status)
    return value == null ? undefined : PLUGIN_INSTALL_STATUS_META[value]
}

export function pluginInstallStatusBadge(
    status: NameValueEnumMetadata<number> | number | undefined,
): BadgeProps['status'] {
    return statusMetaOf(status)?.badge ?? 'default'
}

export function installStatusSeverity(status: UserPluginInstallStatus): number {
    return statusMetaOf(status)?.severity ?? 0
}

type UserPluginInstallStatus = NameValueEnumMetadata<number> | number | undefined
