import {defineComponent, h, type PropType} from 'vue'
import {Button, Flex} from 'antdv-next'
import {CloseOutlined, DownloadOutlined, SettingOutlined} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {useLocale} from '../../../../_util/useLocale'
import type {PluginInstallModalVariant} from "../../types.ts";
import {PLUGIN_INSTALL_MODAL_VARIANT_VALUE} from "../../constants.ts";
import type {AgentHubLocale} from "../../../../locale";

/*export type InstallFooterAction = 'install' | 'save'*/

const FOOTER_BUTTON: Record<PluginInstallModalVariant, {
    labelKey: keyof AgentHubLocale
    icon: typeof DownloadOutlined
}> = {
    [PLUGIN_INSTALL_MODAL_VARIANT_VALUE.INSTALL]: {
        labelKey: PLUGIN_INSTALL_MODAL_VARIANT_VALUE.INSTALL,
        icon: DownloadOutlined,
    },
    [PLUGIN_INSTALL_MODAL_VARIANT_VALUE.MANAGE]: {
        labelKey: 'save',
        icon: SettingOutlined,
    },
}

const InstallModalFooter = defineComponent({
    name: 'LAgentHubInstallModalFooter',
    props: {
        variant: {type: String as PropType<PluginInstallModalVariant>, required: true},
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
            const spec = FOOTER_BUTTON[props.variant]
            //const Icon = spec.icon
            return (
                <Flex justify="flex-end" gap="small" class={`${config.value.getPrefixCls('modal-footer')}`}>
                    <Button
                        type="primary"
                        loading={props.spinning}
                        onClick={() => emit('ok')}
                        v-slots={{icon: () => h(spec?.icon)}}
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
