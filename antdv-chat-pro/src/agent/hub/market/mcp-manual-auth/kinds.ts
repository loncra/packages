import type {KeyValueRow} from '@loncra/antdv'
import {getEnumValue} from '@loncra/client/commons'
import {
  AI_SERVER_API_KEY_MODE,
  type McpPackageEntity,
  type UserPluginRequestBody,
} from '@loncra/client/ai'

function buildManualAuthRow(item: { key: string; placeholder: string }): KeyValueRow {
    return {
        id: item.key, key: item.key,
        value: '',
        placeholder: item.placeholder,
        editing: true,
    }
}

export function seedManualAuthRows(form: UserPluginRequestBody, pkg: McpPackageEntity): string | undefined {
    const authConfig = pkg.metadata?.authConfig
    if (getEnumValue(pkg.authMode) !== AI_SERVER_API_KEY_MODE.MANUAL || authConfig == null) {
        return undefined
    }
    const items = authConfig.items ?? []
    const position = authConfig.position
    if (items.length === 0) {
        return undefined
    }
    const metadata = form.metadata!
    metadata[position] ??= items.map((item) => buildManualAuthRow(item))
    return position
}
