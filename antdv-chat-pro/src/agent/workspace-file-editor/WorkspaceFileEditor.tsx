import {computed, defineComponent, type PropType, ref} from 'vue'
import type {WorkspaceFileEditorProps} from './types'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import type {SourceOfTruthMetadata} from '@loncra/client/ai'
import type {FileViewNode} from '../../file-view'
import FileManager, {type FileManagerExpose} from '../../file-manager'
import {fillChildSize, readSize} from '../../_util/readSize'
import {createWorkspaceFileSource} from './useWorkspaceFileSource'
import useStyle from './style'

const WorkspaceFileEditor = defineComponent({
    name: 'LWorkspaceFileEditor',
    inheritAttrs: false,
    props: {
        workspaceId: {type: String, required: true},
        sourceOfTruth: {type: Object as PropType<SourceOfTruthMetadata>, required: true},
        name: String,
        height: {type: [String, Number], default: '100%'},
        fallback: Function as PropType<WorkspaceFileEditorProps['fallback']>,
    },
    setup(props, {attrs, expose}) {
        const config = useConfig()
        const prefixCls = computed(() =>
            config.value.getPrefixCls('workspace-file-editor', 'loncra-workspace-file-editor'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const managerRef = ref<FileManagerExpose>()
        const source = computed(() => {
            const workspaceId = props.workspaceId
            const sourceOfTruth = props.sourceOfTruth
            return createWorkspaceFileSource(() => workspaceId, () => sourceOfTruth)
        })

        expose({
            hasDirty: () => managerRef.value?.hasDirty() ?? false,
            confirmDiscard: () => managerRef.value?.confirmDiscard() ?? Promise.resolve(true),
            reload: () => managerRef.value?.reload() ?? Promise.resolve(),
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
                        attrClass as string,
                    )}
                    style={[readSize(props.height), attrStyle] as never}
                >
                    <FileManager
                        ref={managerRef}
                        class={`${prefixCls.value}-view`}
                        source={source.value}
                        name={props.name}
                        height={fillChildSize(props.height)}
                        treePanel={{placement: 'right', collapsed: true}}
                        v-slots={{
                            fallback: props.fallback
                                ? ({node}: {node: FileViewNode}) => props.fallback?.(node)
                                : undefined,
                        }}
                    />
                </div>
            )
        }
    },
})

export default WorkspaceFileEditor
