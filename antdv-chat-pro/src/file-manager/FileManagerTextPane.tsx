import {defineComponent, type PropType} from 'vue'
import {Empty, Flex, Spin} from 'antdv-next'
import {classNames} from '@loncra/antdv'
import {FileTextCodeEditor} from '../file-view'
import {useLocale} from '../_util/useLocale'
import type {FileManagerTextPaneProps} from './types'
import {useFileManagerText} from './useFileManagerText'

const FileManagerTextPane = defineComponent({
    name: 'LFileManagerTextPane',
    inheritAttrs: false,
    props: {
        node: {
            type: Object as PropType<FileManagerTextPaneProps['node']>,
            required: true,
        },
        source: {
            type: Object as PropType<FileManagerTextPaneProps['source']>,
            required: true,
        },
        prefixCls: {
            type: String,
            required: true,
        },
        hashId: String,
        cssVarCls: String,
        register: {
            type: Function as PropType<FileManagerTextPaneProps['register']>,
            required: true,
        },
    },
    setup(props) {
        const locale = useLocale('FileView')
        const text = useFileManagerText({
            node: () => props.node,
            source: () => props.source,
            register: props.register,
        })

        return () => (
            <Spin
                spinning={text.loading.value}
                class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-full-spin`)}
            >
                <div class={classNames(props.hashId, `${props.prefixCls}-pane`)}>
                    {!text.ready.value ? null : text.failed.value ? (
                        <Flex
                            class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-pane`)}
                            align="center"
                            justify="center"
                        >
                            <Empty description={locale.value.unsupported}/>
                        </Flex>
                    ) : (
                        <FileTextCodeEditor
                            ext={text.context.value.ext}
                            readonly={false}
                            modelValue={text.content.value}
                            prefixCls={props.prefixCls}
                            hashId={props.hashId}
                            cssVarCls={props.cssVarCls}
                            onUpdate:modelValue={text.setContent}
                        />
                    )}
                </div>
            </Spin>
        )
    },
})

export default FileManagerTextPane
