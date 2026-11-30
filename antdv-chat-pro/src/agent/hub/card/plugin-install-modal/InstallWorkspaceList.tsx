import {computed, defineComponent, type PropType, type SlotsType} from 'vue'
import {Checkbox, Empty, Flex, FormItem, Typography} from 'antdv-next'
import {FolderOpenOutlined, FolderOutlined} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import {getEnumValue} from '@loncra/client/commons'
import {
  type PluginInstallGroup,
  type UserPluginRequestBody,
} from '@loncra/client/ai'
import {isDefaultWorkspace} from '../../../conversation/useAgentConversations'
import {useLocale} from '../../../../_util/useLocale'
import useStyle, {AGENT_HUB_INSTALL_PREFIX} from './style'
import type {AgentConversationRecord} from '../../../conversation'
import type {PluginCardRecord, PluginWorkspaceExtraSlotCtx} from '../../types'

const InstallWorkspaceList = defineComponent({
  name: 'LAgentHubInstallWorkspaceList',
  props: {
    records: {type: Array as PropType<AgentConversationRecord[]>, required: true},
    form: {type: Object as PropType<UserPluginRequestBody>, required: true},
    record: {type: Object as PropType<PluginCardRecord>, default: undefined},
    group: {type: Object as PropType<PluginInstallGroup>, default: undefined},
    toggleWorkspace: {type: Function as PropType<(id: string, checked: boolean) => void>, required: true},
  },
  slots: Object as SlotsType<{
    workspaceItemExtra?: (ctx: PluginWorkspaceExtraSlotCtx) => unknown
  }>,
  setup(props, {slots}) {
    const locale = useLocale('AgentHub')
    const config = useConfig()
    const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-install', AGENT_HUB_INSTALL_PREFIX))
    const [hashId, cssVarCls] = useStyle(prefixCls)

    async function validateWorkspaces(): Promise<void> {
      if ((props.form.workspaces ?? []).length > 0) {
        return
      }
      return Promise.reject(locale.value.workspaceRequired)
    }

    return () => (
      <FormItem
        name="workspaces"
        label={locale.value.workspace}
        rules={[{validator: validateWorkspaces, trigger: 'change', required: true}]}
      >
        {props.records.length > 0
          ? (
            <Flex vertical gap="small">
              {props.records.map((item, index) => {
                const id = item.id as string
                const Icon = isDefaultWorkspace(getEnumValue(item.type)) ? FolderOpenOutlined : FolderOutlined
                return (
                  <Flex key={id} align="center" gap="small">
                    <Flex align="center" class={classNames(hashId.value, cssVarCls.value, `${prefixCls.value}-main`)}>
                      <Checkbox
                        class={classNames(hashId.value, cssVarCls.value, `${prefixCls.value}-checkbox`)}
                        checked={(props.form.workspaces ?? []).map((selected) => selected.id).includes(id)}
                        onChange={(e: { target: { checked: boolean } }) => props.toggleWorkspace(id, e.target.checked)}
                      >
                        <Flex align="center" gap="small" class={classNames(hashId.value, cssVarCls.value, `${prefixCls.value}-label`)}>
                          <Icon
                            class={classNames(
                              hashId.value,
                              cssVarCls.value,
                              item.tone ? `${prefixCls.value}-${item.tone}` : undefined,
                            )}
                          />
                          <Typography.Text ellipsis>{item.name}</Typography.Text>
                        </Flex>
                      </Checkbox>
                    </Flex>
                    {slots.workspaceItemExtra?.({workspace: item, index, record: props.record, form: props.form, group: props.group})}
                  </Flex>
                )
              })}
            </Flex>
          )
          : <Empty description={locale.value.workspaceEmpty} />}
      </FormItem>
    )
  },
})

export default InstallWorkspaceList
