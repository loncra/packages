import {defineComponent, type PropType} from 'vue'
import {Button, Flex} from 'antdv-next'
import {CloseOutlined, DownloadOutlined, SettingOutlined} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {useLocale} from '../../../../_util/useLocale'

export type InstallFooterAction = 'install' | 'save'

const FOOTER_BUTTON: Record<InstallFooterAction, {labelKey: 'install' | 'save'; icon: typeof DownloadOutlined}> = {
  install: {labelKey: 'install', icon: DownloadOutlined},
  save: {labelKey: 'save', icon: SettingOutlined},
}

const InstallModalFooter = defineComponent({
  name: 'LAgentHubInstallModalFooter',
  props: {
    action: {type: String as PropType<InstallFooterAction>, required: true},
    spinning: {type: Boolean, default: false},
  },
  emits: {
    ok: () => true,
    close: () => true,
  },
  setup(props, {emit}) {
    const locale = useLocale('AgentHub')
    const config = useConfig()

    return () => {
      const spec = FOOTER_BUTTON[props.action]
      const Icon = spec.icon
      return (
        <Flex justify="flex-end" gap="small" class={`${config.value.getPrefixCls('modal-footer')}`}>
          <Button
            type="primary"
            loading={props.spinning}
            onClick={() => emit('ok')}
            v-slots={{icon: () => <Icon/>}}
          >
            {locale.value[spec.labelKey]}
          </Button>
          <Button
              type="primary"
              danger
              disabled={props.spinning}
              onClick={() => emit('close')}
              v-slots={{icon: () => <CloseOutlined/>}}
          >
            {locale.value.cancel}
          </Button>
        </Flex>
      )
    }
  },
})

export default InstallModalFooter
