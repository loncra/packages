import {computed, h, reactive, ref, watch} from 'vue'
import type {MenuItemType} from 'antdv-next'
import {FolderOpenOutlined, FolderOutlined} from '@antdv-next/icons'
import {
    getEnumValue,
    type IdValueMetadata,
    ResourceServerService,
    SYSTEM_ENUM_TYPE,
    SYSTEM_MODULE_NAME
} from '@loncra/client/commons'
import {
    AI_SERVER_AGENT_CHAT_TYPE,
    AI_SERVER_MODEL_TYPE,
    type ModelSettingEntity,
    ModelSettingService,
} from '@loncra/client/ai'
import {useIconFontRender} from '@loncra/antdv'
import {useLocale} from '../../_util/useLocale'
import {chatTypeIcon, toModelMenuItems} from './agentMenus'
import {typeColor, workspaceChipColor} from './senderKinds'
import {isDefaultWorkspace} from '../conversation/useAgentConversations'
import type {AgentChatTarget} from '../types'
import type {AgentSenderChoice, AgentSenderWorkspace} from './types.ts'

interface AgentChatOptionData {
    models: ModelSettingEntity[]
    types: IdValueMetadata<number, string>[]
}

let optionDataCache: AgentChatOptionData | undefined

async function loadAgentChatOptionData(): Promise<AgentChatOptionData> {
    if (!optionDataCache) {
        const modelSettingService = new ModelSettingService()
        const enumerate = await ResourceServerService.getServiceEnumerate<number, string>(
            SYSTEM_MODULE_NAME.AI_SERVER,
            SYSTEM_ENUM_TYPE.AGENT_CHAT_TYPE_ENUM,
        )
        const model = await modelSettingService.findEnabled({
            'filter_[type_eq]': AI_SERVER_MODEL_TYPE.CHAT,
        })
        optionDataCache = {models: model.data || [], types: enumerate.data || []}
    }
    return optionDataCache
}

function workspaceChip(workspace: AgentChatTarget['workspace'], label: string): AgentSenderWorkspace | undefined {
    const name = workspace?.name
    if (!workspace || !name) {
        return undefined
    }
    return {
        title: `${label}: ${name}`,
        color: workspaceChipColor(workspace, workspace.tone),
        variant: 'outlined',
        icon: () => h(isDefaultWorkspace(getEnumValue(workspace.type)) ? FolderOpenOutlined : FolderOutlined),
    }
}

export function useAgentSenderOptions(options: {
    target: () => AgentChatTarget | undefined
}) {
    const locale = useLocale('AgentChat')
    const iconFontRender = useIconFontRender()
    const models = ref<ModelSettingEntity[]>([])
    const types = ref<IdValueMetadata<number, string>[]>([])
    const modelOptions = ref<MenuItemType[]>([])
    const typeOptions = ref<MenuItemType[]>([])
    const form = reactive({
        type: AI_SERVER_AGENT_CHAT_TYPE.AGENT as number,
        modelId: undefined as number | undefined,
    })

    async function loadOptions(): Promise<void> {
        const cached = await loadAgentChatOptionData()
        models.value = cached.models
        types.value = cached.types
        typeOptions.value = types.value.map((item) => ({
            key: String(item.id),
            label: item.value,
            icon: () => h(chatTypeIcon(item.id)),
        }))
        modelOptions.value = toModelMenuItems(models.value, iconFontRender)
        const first = models.value[0]
        if (form.modelId == null && first?.id != null) {
            form.modelId = first.id
        }
    }

    void loadOptions()

    const currentModel = computed(() => models.value.find((item) => item.id === form.modelId))

    const workspaceView = computed<AgentSenderWorkspace | undefined>(() => {
        const target = options.target()
        return target ? workspaceChip(target.workspace, locale.value.workspace) : undefined
    })

    const modelView = computed<AgentSenderChoice | undefined>(() => {
        const model = currentModel.value
        if (!model) {
            return undefined
        }
        return {
            label: `${model.manufacturer.name}:${model.name}`,
            icon: model.icon,
            items: modelOptions.value,
            selectedKeys: [String(model.id)],
        }
    })

    const typeView = computed<AgentSenderChoice>(() => {
        const matched = types.value.find((item) => item.id === form.type)
        return {
            label: matched?.value,
            color: typeColor(form.type),
            items: typeOptions.value,
            selectedKeys: [String(matched?.id ?? form.type)],
        }
    })

    function applyConversationModel(session: AgentChatTarget['conversation']): void {
        if (!session) {
            form.modelId = undefined
            form.type = AI_SERVER_AGENT_CHAT_TYPE.AGENT
            return
        }
        if (session.lastModel?.id != null) {
            form.modelId = session.lastModel.id
        }
        if (session.lastChatType != null) {
            form.type = getEnumValue(session.lastChatType)
        }
    }

    watch(() => options.target(), (target) => {
        applyConversationModel(target ? (target.conversation ?? target.workspace) : undefined)
    })

    return {
        form,
        loadOptions,
        workspaceView,
        modelView,
        typeView,
    }
}
