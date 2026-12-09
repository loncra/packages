import {ApiOutlined, AppstoreOutlined, StarOutlined} from '@antdv-next/icons'
import {AI_SERVER_PLUGIN_TYPE} from '@loncra/client/ai'

export const PLUGIN_TYPE_ICONS = {
    [AI_SERVER_PLUGIN_TYPE.MCP]: ApiOutlined,
    [AI_SERVER_PLUGIN_TYPE.SKILL]: StarOutlined,
} as const

export const PLUGIN_TYPE_FALLBACK_ICON = AppstoreOutlined

export const USER_INSTALLED_PLUGIN_NAME = 'installed'

export const PLUGIN_INSTALL_MODAL_VARIANT_VALUE = {
    INSTALL: 'install',
    MANAGE: 'manage'
} as const
