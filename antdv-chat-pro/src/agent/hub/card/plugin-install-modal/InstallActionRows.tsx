import {defineComponent, type PropType} from 'vue'
import {Button, Flex, FormItem, Popconfirm, Space, Switch, Tooltip, Typography} from 'antdv-next'
import {DeleteOutlined, QuestionCircleOutlined} from '@antdv-next/icons'
import {
  AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
  type PluginInstallGroup,
  type UserPluginInstallResult,
} from '@loncra/client/ai'
import {useLocale} from '../../../../_util/useLocale'
import type {WorkspaceMeta} from '../../installGroupKinds'
import type {WorkspaceScopeOption} from '../../types'

// 状态行只在"已安装记录的生效范围 = form 当前范围"时出现：
// ALL 记录 + ALL 视图 → 可切换；SPECIFIED 记录 + SPECIFIED 视图 → 只读展示；跨范围一律隐藏
const InstallActionRows = defineComponent({
  name: 'LAgentHubInstallActionRows',
  props: {
    group: {type: Object as PropType<PluginInstallGroup>, default: undefined},
    workspaceScope: {type: [String, Number] as PropType<WorkspaceScopeOption | number>, default: undefined},
    scopedRow: {type: Object as PropType<UserPluginInstallResult>, default: undefined},
    scopedSelected: {type: Array as PropType<WorkspaceMeta[]>, default: () => []},
    statusChecked: {type: Boolean, default: false},
    statusLoading: {type: Boolean, default: false},
  },
  emits: {
    toggle: () => true,
    uninstall: () => true,
  },
  setup(props, {emit}) {
    const locale = useLocale('AgentHub')

    return () => {
      if (props.group == null) {
        return null
      }
      const statusVisible = (props.scopedRow != null)
        === (props.workspaceScope === AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL)
      const uninstallVisible = props.scopedRow != null || props.scopedSelected.length > 0
      return (
        <>
          {statusVisible
            ? (
              <FormItem
                name="status"
                layout="horizontal"
                labelAlign="left"
                labelCol={{flex: 'auto'}}
                wrapperCol={{flex: 'auto'}}
                v-slots={{label: () => {
                  return (
                    <Space>
                      <Typography.Text>{locale.value.status}</Typography.Text>
                      {
                        props.scopedRow == null
                          ? (
                            <Tooltip title={locale.value.statusWorkspaceHelp}>
                              <QuestionCircleOutlined />
                            </Tooltip>
                          )
                          : null
                      }
                    </Space>
                  )
                }}}
              >
                <Flex justify="flex-end">
                  <Popconfirm
                    title={locale.value.statusConfirmTitle}
                    onConfirm={() => emit('toggle')}
                  >
                    <Switch
                      disabled={props.scopedRow == null}
                      checked-children={locale.value.enable}
                      un-checked-children={locale.value.disable}
                      checked={props.statusChecked}
                      loading={props.statusLoading}
                    />
                  </Popconfirm>
                </Flex>
              </FormItem>
            )
            : null}
          {uninstallVisible
            ? (
              <FormItem
                name="uninstall"
                label={locale.value.uninstallPlugin}
                layout="horizontal"
                labelAlign="left"
                labelCol={{flex: 'auto'}}
                wrapperCol={{flex: 'auto'}}
              >
                <Flex justify="flex-end">
                  <Popconfirm
                    title={locale.value.uninstallConfirmTitle}
                    onConfirm={() => emit('uninstall')}
                  >
                    <Button
                      danger
                      size="small"
                      v-slots={{icon: () => <DeleteOutlined/>}}
                    >
                      {locale.value.uninstall}
                    </Button>
                  </Popconfirm>
                </Flex>
              </FormItem>
            )
            : null}
        </>
      )
    }
  },
})

export default InstallActionRows
