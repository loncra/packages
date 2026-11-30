import {computed, defineComponent, type PropType} from 'vue'
import {Flex, FormItem, type RadioChangeEvent, RadioGroup} from 'antdv-next'
import {
  AI_SERVER_PLUGIN_INSTALL_USER_SCOPE,
  AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
} from '@loncra/client/ai'
import {useLocale} from '../../../../_util/useLocale'
import type {WorkspaceScopeOption} from '../../types'

const InstallScopeRows = defineComponent({
  name: 'LAgentHubInstallScopeRows',
  props: {
    showOwnership: {type: Boolean, default: false},
    ownership: {type: Number, default: undefined},
    workspaceScope: {type: [String, Number] as PropType<WorkspaceScopeOption | number>, default: undefined},
    hasWorkspaces: {type: Boolean, default: false},
  },
  emits: {
    ownershipChange: (_ownership: number) => true,
    workspaceScopeChange: (_scope: WorkspaceScopeOption) => true,
  },
  setup(props, {emit}) {
    const locale = useLocale('AgentHub')
    const ownershipOptions = computed(() => [
      {value: AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER, label: locale.value.ownershipPersonal},
      {value: AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE, label: locale.value.ownershipEnterprise},
    ])
    const scopeOptions = computed(() => {
      const options: {value: WorkspaceScopeOption, label: string}[] = [
        {value: AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL, label: locale.value.workspaceScopeAll},
      ]
      if (props.hasWorkspaces) {
        options.push({value: AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.SPECIFIED, label: locale.value.workspaceScopeSpecific})
      }
      return options
    })

    return () => (
      <>
        {props.showOwnership
          ? (
            <FormItem
                name="ownership"
                label={locale.value.ownership}
                layout="horizontal"
                labelAlign="left"
                labelCol={{flex: 'auto'}}
                wrapperCol={{flex: 'auto'}}
            >
              <Flex justify="flex-end">
                <RadioGroup
                  value={props.ownership}
                  options={ownershipOptions.value}
                  onChange={(e: RadioChangeEvent) => emit('ownershipChange', e.target.value as number)}
                />
              </Flex>
            </FormItem>
          )
          : null}
        <FormItem
            name="workspaceScope"
            label={locale.value.workspaceScope}
            layout="horizontal"
            labelAlign="left"
            labelCol={{flex: 'auto'}}
            wrapperCol={{flex: 'auto'}}
        >
          <Flex justify="flex-end">
            <RadioGroup
              value={props.workspaceScope}
              options={scopeOptions.value}
              onChange={(e: RadioChangeEvent) => emit('workspaceScopeChange', e.target.value as WorkspaceScopeOption)}
            />
          </Flex>
        </FormItem>
      </>
    )
  },
})

export default InstallScopeRows
