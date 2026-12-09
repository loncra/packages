import {computed, defineComponent, type PropType, ref} from 'vue'
import {Collapse} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import {useLocale} from '../../../../../_util/useLocale.ts'
import {ensureReleases, isReleasesLoaded, releaseEntriesOf} from '../../useSkillReleases.ts'
import SkillReleaseChangeLog from './SkillReleaseChangeLog.tsx'
import useStyle, {AGENT_HUB_CHANGELOG_PREFIX} from './style'
import type {PluginPackageMetadata} from "@loncra/client";


// hub 内部用：按包记录加载共享缓存中的 releases，折叠面板展开时才拉取
const SkillReleaseChangeLogPanel = defineComponent({
    name: 'LAgentHubSkillReleaseChangeLogPanel',
    props: {
        record: {type: Object as PropType<PluginPackageMetadata>, required: true},
        timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
    },
    setup(props) {
        const locale = useLocale('AgentHub')
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-changelog', AGENT_HUB_CHANGELOG_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const openKeys = ref<string[]>([])
        const packageId = computed(() => props.record?.id)
        const dataSource = computed(() => packageId.value == null ? [] : releaseEntriesOf(packageId.value))
        const loading = computed(() => packageId.value == null || !isReleasesLoaded(packageId.value))

        function onCollapseChange(keys: string[]): void {
            openKeys.value = keys
            if (keys.includes('changelog') && packageId.value != null) {
                void ensureReleases(packageId.value)
            }
        }

        return () => {
            if (packageId.value == null) {
                return null
            }
            return (
                <Collapse
                    ghost
                    class={classNames(prefixCls.value, hashId.value, cssVarCls.value, `${prefixCls.value}-collapse`)}
                    activeKey={openKeys.value}
                    onChange={onCollapseChange}
                    items={[{key: 'changelog', label: locale.value.changelog}]}
                    v-slots={{
                        contentRender: () => (
                            <SkillReleaseChangeLog dataSource={dataSource.value} loading={loading.value} timeText={props.timeText}/>
                        ),
                    }}
                />
            )
        }
    },
})

export default SkillReleaseChangeLogPanel
