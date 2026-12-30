import {defineComponent} from 'vue'
import {Flex, Result} from 'antdv-next'
import {classNames} from '@loncra/antdv'
import {useLocale} from '../../../_util/useLocale'

const UnsupportedPane = defineComponent({
    name: 'LFileUnsupportedPane',
    inheritAttrs: false,
    props: {
        prefixCls: {
            type: String,
            required: true,
        },
        hashId: String,
        cssVarCls: String,
    },
    setup(props) {
        const locale = useLocale('FileView')
        return () => (
            <Flex
                class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-pane`)}
                align="center"
                justify="center"
            >
                <Result status="warning" subTitle={locale.value.unsupported}/>
            </Flex>
        )
    },
})

export default UnsupportedPane
