import {computed, defineComponent, type PropType, type SlotsType, type VNode} from 'vue'
import {Badge, Tabs} from 'antdv-next'
import {CloudServerOutlined, ShopOutlined} from '@antdv-next/icons'
import {AI_SERVER_PLUGIN_INSTALL_USER_SCOPE, type PluginInstallGroup} from '@loncra/client/ai'
import {AuthServerService} from '@loncra/client/auth'
import {useLocale} from '../../../../_util/useLocale'
import {hasInstallForScope, isUpgradePending, scopeGroup} from '../../installGroupKinds'
import type {PluginCardRecord} from '../../types'
import type {Self} from '../../../types'

const InstallOwnershipTabs = defineComponent({
  name: 'LAgentHubInstallOwnershipTabs',
  props: {
    activeScope: {type: Number, required: true},
    record: {type: Object as PropType<PluginCardRecord>, default: undefined},
    group: {type: Object as PropType<PluginInstallGroup>, default: undefined},
    self: {type: Object as PropType<Self>, default: undefined},
  },
  emits: {
    change: (_ownership: number) => true,
  },
  slots: Object as SlotsType<{
    default?: () => unknown
  }>,
  setup(props, {emit, slots}) {
    const locale = useLocale('AgentHub')
    const showPersonalTab = computed(() =>
      hasInstallForScope(props.group, AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER),
    )
    const showEnterpriseTab = computed(() =>
      AuthServerService.isEnterpriseOwner(props.self)
      && hasInstallForScope(props.group, AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE),
    )

    function pendingOfScope(ownership: number): boolean {
      return props.record != null && isUpgradePending(scopeGroup(props.group, ownership), props.record)
    }

    const items = computed(() => {
      const tabs: {key: string, label: string, icon: VNode}[] = []
      if (showPersonalTab.value) {
        tabs.push({
          key: String(AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER),
          label: locale.value.ownershipPersonal,
          icon: <CloudServerOutlined />,
        })
      }
      if (showEnterpriseTab.value) {
        tabs.push({
          key: String(AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE),
          label: locale.value.ownershipEnterprise,
          icon: <ShopOutlined />,
        })
      }
      return tabs.map((item) => ({
        ...item,
        label: (
          <Badge dot={pendingOfScope(Number(item.key))} offset={[4, 0]}>
            <span>{item.label}</span>
          </Badge>
        ),
      }))
    })

    return () => (
      <Tabs
        activeKey={String(props.activeScope)}
        size="small"
        items={items.value}
        onUpdate:activeKey={(key: string | number) => emit('change', Number(key))}
        v-slots={{contentRender: () => slots.default?.()}}
      />
    )
  },
})

export default InstallOwnershipTabs
