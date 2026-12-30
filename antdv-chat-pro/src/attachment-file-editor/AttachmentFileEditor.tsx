import {computed, defineComponent, type PropType} from 'vue'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import FileManager from '../file-manager'
import {fillChildSize, readSize} from '../_util/readSize'
import {innerViewClasses, innerViewStyles} from '../file-view/_util/innerRegions'
import type {AttachmentFileEditorProps} from './types'
import {createAttachmentSource} from './useAttachmentSource'
import useStyle from './style'

const AttachmentFileEditor = defineComponent({
    name: 'LAttachmentFileEditor',
    inheritAttrs: false,
    props: {
        bucket: {type: String, required: true},
        path: {type: String, required: true},
        readonly: {type: Boolean, default: false},
        name: String,
        height: [String, Number],
        maxHeight: [String, Number],
        treePanel: Object as PropType<AttachmentFileEditorProps['treePanel']>,
        getIcon: Function as PropType<AttachmentFileEditorProps['getIcon']>,
        prefixCls: String,
        rootClass: String,
        classes: Object as PropType<AttachmentFileEditorProps['classes']>,
        styles: Object as PropType<AttachmentFileEditorProps['styles']>,
    },
    setup(props, {attrs}) {
        const config = useConfig()
        const prefixCls = computed(() =>
            config.value.getPrefixCls('attachment-file-editor', props.prefixCls ?? 'loncra-attachment-file-editor'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const source = computed(() => createAttachmentSource(() => props.bucket, () => props.path))

        return () => {
            const {class: attrClass, style: attrStyle, ...rest} = attrs
            return (
                <div
                    {...rest}
                    class={classNames(
                        prefixCls.value,
                        hashId.value,
                        cssVarCls.value,
                        props.classes?.root,
                        props.rootClass,
                        attrClass as string,
                    )}
                    style={[readSize(props.height, props.maxHeight), props.styles?.root, attrStyle] as never}
                >
                    <FileManager
                        class={`${prefixCls.value}-view`}
                        source={source.value}
                        readonly={props.readonly}
                        name={props.name}
                        height={fillChildSize(props.height)}
                        maxHeight={fillChildSize(props.maxHeight)}
                        treePanel={props.treePanel}
                        getIcon={props.getIcon}
                        classes={innerViewClasses(props.classes)}
                        styles={innerViewStyles(props.styles)}
                    />
                </div>
            )
        }
    },
})

export default AttachmentFileEditor
