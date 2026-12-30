import {computed, defineComponent, type PropType, ref, watch} from 'vue'
import {Splitter, SplitterPanel} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '@loncra/antdv'
import {readSize} from '../_util/readSize'
import FileConversation from './conversation/FileConversation'
import FileTabs from './tabs/FileTabs'
import type {FileViewClasses, FileViewProps, FileViewStyles, FileViewTreePanel} from './types'
import {FILE_VIEW_TREE_PANEL} from './constants'
import {useFileView} from './useFileView'
import useStyle from './style'

function treePanelValue<K extends keyof FileViewTreePanel>(
    panel: FileViewTreePanel | undefined,
    key: K,
): NonNullable<FileViewTreePanel[K]> {
    return panel?.[key] ?? FILE_VIEW_TREE_PANEL[key]
}

function resolveTreePanel(panel: FileViewTreePanel | undefined) {
    return {
        placement: treePanelValue(panel, 'placement'),
        defaultSize: treePanelValue(panel, 'defaultSize'),
        min: treePanelValue(panel, 'min'),
        max: treePanelValue(panel, 'max'),
        collapsed: treePanelValue(panel, 'collapsed'),
    }
}

const FileView = defineComponent({
    name: 'LFileView',
    inheritAttrs: false,
    props: {
        source: {
            type: Object as PropType<FileViewProps['source']>,
            required: true,
        },
        name: String,
        height: [String, Number],
        maxHeight: [String, Number],
        treePanel: Object as PropType<FileViewProps['treePanel']>,
        getIcon: Function as PropType<FileViewProps['getIcon']>,
        confirmClose: Function as PropType<FileViewProps['confirmClose']>,
        dirty: Function as PropType<FileViewProps['dirty']>,
        onDownload: Function as PropType<FileViewProps['onDownload']>,
        toolbarActions: Array as PropType<FileViewProps['toolbarActions']>,
        menuItems: Function as PropType<FileViewProps['menuItems']>,
        prefixCls: String,
        rootClass: String,
        classes: Object as PropType<FileViewClasses>,
        styles: Object as PropType<FileViewStyles>,
    },
    setup(props, {attrs, slots, expose}) {
        const config = useConfig()
        const prefixCls = computed(() =>
            config.value.getPrefixCls('file-view', props.prefixCls ?? 'loncra-file-view'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const conversationRef = ref<{ revealItem: (key: string) => void }>()
        const initialTreePanel = resolveTreePanel(props.treePanel)
        const treeCollapsed = ref(initialTreePanel.collapsed)
        const treeSize = ref<string | number>(initialTreePanel.defaultSize)
        watch(
            () => resolveTreePanel(props.treePanel).collapsed,
            (collapsed) => {
                treeCollapsed.value = collapsed
            },
        )
        const model = useFileView({
            source: () => props.source,
            getIcon: () => props.getIcon,
            confirmClose: props.confirmClose,
        })

        function reveal(id: string) {
            model.expandAncestors(id)
            const current = model.state.value.tabs.find((tab) => tab.id === id)
                ?? model.state.value.selected
            if (current?.id === id) {
                model.state.value.selected = current
            }
            void conversationRef.value?.revealItem(id)
        }

        expose({
            reveal,
            reload: model.reload,
            closeTabs: model.closeTabs,
        })

        const hashed = (...names: (string | undefined)[]) =>
            classNames(hashId.value, cssVarCls.value, ...names)

        function treePanelIndex() {
            return resolveTreePanel(props.treePanel).placement === 'right' ? 1 : 0
        }

        function applyTreeSize(sizes: number[]) {
            const size = sizes[treePanelIndex()]
            if (!treeCollapsed.value && size) {
                treeSize.value = size
            }
        }

        function renderTree() {
            const treePanel = resolveTreePanel(props.treePanel)
            return (
                <SplitterPanel
                    key="tree"
                    class={hashed(`${prefixCls.value}-panel`, props.classes?.panel)}
                    style={props.styles?.panel as never}
                    size={treeCollapsed.value ? 0 : treeSize.value}
                    defaultSize={treePanel.collapsed ? 0 : treePanel.defaultSize}
                    collapsible={{start: true, end: true, showCollapsibleIcon: true}}
                    min={treePanel.min}
                    max={treePanel.max}
                    destroyOnHidden={false}
                >
                    <FileConversation
                        ref={conversationRef}
                        model={model}
                        name={props.name}
                        toolbarActions={props.toolbarActions}
                        menuItems={props.menuItems}
                        title={slots.title
                            ? (node) => slots.title?.({node})
                            : undefined}
                    />
                </SplitterPanel>
            )
        }

        function renderPreview() {
            return (
                <SplitterPanel
                    key="preview"
                    class={hashed(`${prefixCls.value}-panel-main`, props.classes?.panelMain)}
                    style={props.styles?.panelMain as never}
                >
                    <FileTabs
                        model={model}
                        locate={reveal}
                        dirty={props.dirty}
                        onDownload={props.onDownload}
                        open={(node) => props.source.open(node)}
                        tabExtra={slots.tabExtra
                            ? (node) => slots.tabExtra?.({node})
                            : undefined}
                        pane={slots.pane
                            ? (node) => slots.pane?.({node})
                            : undefined}
                        fallback={slots.fallback
                            ? (node) => slots.fallback?.({node})
                            : undefined}
                    />
                </SplitterPanel>
            )
        }

        return () => {
            const {class: attrClass, style: attrStyle, ...rest} = attrs
            const sizeStyle = readSize(props.height, props.maxHeight)
            const tree = renderTree()
            const preview = renderPreview()
            const treeOnRight = resolveTreePanel(props.treePanel).placement === 'right'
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
                    style={[sizeStyle, props.styles?.root, attrStyle] as never}
                >
                    <Splitter
                        class={hashed(`${prefixCls.value}-splitter`, props.classes?.splitter)}
                        style={props.styles?.splitter as never}
                        onResize={applyTreeSize}
                        onCollapse={(collapsed: boolean[], sizes: number[]) => {
                            treeCollapsed.value = collapsed[treePanelIndex()] === true
                            applyTreeSize(sizes)
                        }}
                    >
                        {treeOnRight ? preview : tree}
                        {treeOnRight ? tree : preview}
                    </Splitter>
                </div>
            )
        }
    },
})

export default FileView
