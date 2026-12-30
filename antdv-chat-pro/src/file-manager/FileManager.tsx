import {computed, defineComponent, type PropType, ref} from 'vue'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import useApp from 'antdv-next/dist/app/useApp'
import {classNames} from '@loncra/antdv'
import FileView, {type FileViewExpose} from '../file-view'
import {fillChildSize, readSize} from '../_util/readSize'
import {innerViewClasses, innerViewStyles} from '../file-view/_util/innerRegions'
import {useLocale} from '../_util/useLocale'
import FileManagerUploads from './FileManagerUploads'
import {fileManagerMenus, fileManagerSlots, fileManagerToolbar} from './fileManagerChrome'
import type {FileManagerProps} from './types'
import {useFileManager} from './useFileManager'
import useStyle from './style'

const FileManager = defineComponent({
    name: 'LFileManager',
    inheritAttrs: false,
    props: {
        source: {
            type: Object as PropType<FileManagerProps['source']>,
            required: true,
        },
        readonly: {type: Boolean, default: false},
        name: String,
        height: [String, Number],
        maxHeight: [String, Number],
        treePanel: Object as PropType<FileManagerProps['treePanel']>,
        getIcon: Function as PropType<FileManagerProps['getIcon']>,
        prefixCls: String,
        rootClass: String,
        classes: Object as PropType<FileManagerProps['classes']>,
        styles: Object as PropType<FileManagerProps['styles']>,
    },
    setup(props, {attrs, expose, slots}) {
        const config = useConfig()
        const {message, modal} = useApp()
        const locale = useLocale('FileManager')
        const prefixCls = computed(() =>
            config.value.getPrefixCls('file-manager', props.prefixCls ?? 'loncra-file-manager'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const viewRef = ref<FileViewExpose>()
        const write = useFileManager({
            source: () => props.source,
            locale: () => locale.value,
            message,
            confirm: (options) => modal.confirm(options),
            decide: (content) => new Promise((resolve) => {
                modal.confirm({
                    content,
                    onOk: () => resolve(true),
                    onCancel: () => resolve(false),
                })
            }),
            view: viewRef,
        })

        expose({
            hasDirty: write.hasDirty,
            confirmDiscard: write.confirmDiscard,
            reload: () => viewRef.value?.reload(null) ?? Promise.resolve(),
        })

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
                    {props.readonly ? null : (
                        <FileManagerUploads
                            prefixCls={prefixCls.value}
                            hashId={hashId.value}
                            cssVarCls={cssVarCls.value}
                            session={write.session.value}
                            onFileTrigger={(el) => {
                                write.fileUploadTrigger.value = el ?? undefined
                            }}
                            onDirTrigger={(el) => {
                                write.dirUploadTrigger.value = el ?? undefined
                            }}
                            onUploadChange={write.onUploadChange}
                        />
                    )}
                    <FileView
                        ref={viewRef}
                        class={`${prefixCls.value}-view`}
                        source={props.source}
                        name={props.name}
                        height={fillChildSize(props.height)}
                        maxHeight={fillChildSize(props.maxHeight)}
                        treePanel={props.treePanel}
                        getIcon={props.getIcon}
                        classes={innerViewClasses(props.classes)}
                        styles={innerViewStyles(props.styles)}
                        confirmClose={write.confirmClose}
                        dirty={write.dirty}
                        onDownload={write.download}
                        toolbarActions={fileManagerToolbar(locale.value, write, props.readonly)}
                        menuItems={fileManagerMenus(locale.value, write, props.readonly)}
                        v-slots={fileManagerSlots({
                            locale: locale.value,
                            write,
                            source: props.source,
                            prefixCls: prefixCls.value,
                            hashId: hashId.value,
                            cssVarCls: cssVarCls.value,
                            readonly: props.readonly,
                            fallback: slots.fallback
                                ? ({node}) => slots.fallback?.({node})
                                : undefined,
                        })}
                    />
                </div>
            )
        }
    },
})

export default FileManager
