import {onMounted, ref} from 'vue'
import {
    type DataDictionaryMetadata,
    emptyTotalPage,
    type PageRequest,
    ResourceServerService,
    type RestResult,
    type TotalPage,
    VALUE_TYPE,
} from '@loncra/client/commons'
import {useLocale} from '../../../_util/useLocale'

const ALL_GROUP_CODE = 'system.all'

function withAll(items: DataDictionaryMetadata[], allName: string): DataDictionaryMetadata[] {
    return [
        {code: ALL_GROUP_CODE, name: allName, value: '*', valueType: VALUE_TYPE.STRING},
        ...items,
    ]
}

interface PageEnabledService<T> {
    pageEnabled: (request: PageRequest) => Promise<RestResult<TotalPage<T>>>
}

export function useAgentHubPluginMarket<T>(
    service: PageEnabledService<T>,
    groupCodePrefix: string,
    onLoadData?:(data:TotalPage<T>) => void
) {
    const locale = useLocale('AgentHub')
    const loading = ref(false)
    const install = ref(false)
    const dataSource = ref<TotalPage<T>>(emptyTotalPage<T>())
    const groups = ref<DataDictionaryMetadata[]>([])
    const activeGroupCode = ref<string>()

    function onTabChange(key: string): void {
        activeGroupCode.value = key
        void loadData({number: 1, size: 10})
    }

    async function loadData(request: PageRequest): Promise<void> {
        loading.value = true
        try {
            if (activeGroupCode.value !== ALL_GROUP_CODE) {
                request['filter_[category.code_jeq]'] = activeGroupCode.value
            }
            const result = await service.pageEnabled(request)
            if (result.data) {
                dataSource.value = result.data
                onLoadData?.(result.data)
            }
        } finally {
            loading.value = false
        }
    }

    onMounted(async () => {
        install.value = true
        try {
            const result = await ResourceServerService.findDataDictionariesByCodes([groupCodePrefix])
            if (!result.data) {
                return
            }
            groups.value = withAll(result.data[groupCodePrefix] || [], locale.value.all)
            const first = groups.value[0]
            if (first) {
                onTabChange(first.code)
            }
        } finally {
            install.value = false
        }
    })

    return {
        loading,
        install,
        dataSource,
        groups,
        activeGroupCode,
        onTabChange,
        loadData,
    }
}
