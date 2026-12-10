import type {McpPackageEntity, PluginPackageMetadata, UserMcpPluginInstallMetadata} from "@loncra/client";
import type {KeyValueRowProp} from "@loncra/antdv";
import {reactive} from "vue";

const keyValueRowCache = new Map<Number, KeyValueRowProp[]>()

export function getCacheKeyValueRow(data:McpPackageEntity) {
    const id = data.id as number
    if (keyValueRowCache.has(id)) {
        return keyValueRowCache.get(id)
    }
    const config = data.metadata.authConfig
    if (!config) {
        return []
    }

    const values:KeyValueRowProp[] = (config.items || []).map(i => reactive<KeyValueRowProp>({
        id: i.key,
        key: i.key,
        value: '',
        keyProp:{readonly: true},
        valueProp:{
            props: {
                placeholder: i.placeholder
            }
        },
        hiddeAction: true,
        editing: true,
    }))
    if (values.length <= 0) {
        return []
    }

    keyValueRowCache.set(id, values)
    return values
}

export function setConfigValue(metadata: UserMcpPluginInstallMetadata, record: PluginPackageMetadata) {
    const value = getCacheKeyValueRow(record as McpPackageEntity)
    if (!value || value.length <= 0) {
        return
    }
    if (!metadata.config) {
        const mcpPackageEntity = record as McpPackageEntity
        metadata.authMode = mcpPackageEntity.authMode
        metadata.config = [...value]
    } else {
        metadata.config = value.map(r => {
            const result = {...r}
            const entry = metadata.config.find(s => s.id === r.id)
            if (entry) {
                result.value = entry.value
            }
            return result
        })
    }
}