import {computed, defineComponent, h, ref, type PropType, type SlotsType} from 'vue'
import {Empty, Flex, Spin, Tabs} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames, useIconFontRender} from '@loncra/antdv'
import {pluginTypeIcon} from '../hubKinds'
import useStyle, {AGENT_HUB_MARKET_PREFIX} from './style'

export interface MarketTabItem {
  key: string
  label: string
  icon?: string
}

const MarketTabs = defineComponent({
  name: 'LAgentHubMarketTabs',
  props: {
    items: {type: Array as PropType<MarketTabItem[]>, default: () => []},
    activeKey: {type: String, default: undefined},
    installing: {type: Boolean, default: false},
    loading: {type: Boolean, default: false},
    // 图标兜底域：固定域市场传 SKILL/MCP；不传时按各 item.key（已安装列表的 key 即 targetType）
    targetType: {type: String, default: undefined},
  },
  emits: {
    'update:activeKey': (_key: string) => true,
  },
  slots: Object as SlotsType<{
    default?: (ctx: {activeKey: string | undefined}) => unknown
  }>,
  setup(props, {emit, slots}) {
    const config = useConfig()
    const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-market', AGENT_HUB_MARKET_PREFIX))
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const iconFontRender = useIconFontRender()
    const innerActive = ref<string>()
    const activeKey = computed(() => props.activeKey ?? innerActive.value)

    function renderTabLabel(item: { label?: string; key?: string; metadata?: { icon?: string } }) {
      const target = props.items.find((tab) => tab.key === item.key)
      const icon = target?.icon
        ? iconFontRender(target.icon)
        : h(pluginTypeIcon(props.targetType ?? target?.key ?? item.key ?? ''))
      return (
        <Flex gap="small">
          {icon}
          <span>{item.label}</span>
        </Flex>
      )
    }

    return () => {
      const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value)
      return (
        <div class={rootClass}>
          <Spin spinning={props.installing} class={`${prefixCls.value}-full-spin`}>
            {props.items.length ?
                <Tabs
                  class={`${prefixCls.value}-tabs`}
                  activeKey={activeKey.value}
                  tabPlacement="start"
                  classes={{
                    body: `${prefixCls.value}-tabs-body`,
                    content: `${prefixCls.value}-tabs-content`,
                  }}
                  items={props.items.map((item) => ({
                    key: item.key,
                    label: item.label,
                    metadata: {icon: item.icon},
                  }))}
                  onUpdate:activeKey={(key: string) => {
                    innerActive.value = key
                    emit('update:activeKey', key)
                  }}
                  v-slots={{
                    labelRender: ({item}: { item: { label?: string; key?: string; metadata?: { icon?: string } } }) => renderTabLabel(item),
                    contentRender: () => (
                        <Spin spinning={props.loading} class={`${prefixCls.value}-full-spin`}>
                          {slots.default?.({activeKey: activeKey.value}) ?? (
                              <Flex class={`${prefixCls.value}-empty`} justify="center" align="center">
                                <Empty/>
                              </Flex>
                          )}
                        </Spin>
                    ),
                  }}
              />
            : <Flex class={`${prefixCls.value}-empty`} justify="center" align="center">
              <Empty/>
            </Flex>
            }
          </Spin>
        </div>
      )
    }
  },
})

export default MarketTabs
