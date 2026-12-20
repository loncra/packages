import {defineComponent} from 'vue'
import {classNames} from '@loncra/antdv'
import {Markdown, MarkdownCodeRenderer} from '@loncra/antdv-chat'
import {markdownAttrs} from '../../useAgentAssistantContent'

const AgentMarkdownToolContent = defineComponent({
    name: 'LAgentMarkdownToolContent',
    inheritAttrs: false,
    props: {
        output: {
            type: String,
            required: true,
        },
        prefixCls: {
            type: String,
            required: true,
        },
        hashId: String,
        cssVarCls: String,
    },
    setup(props) {
        return () => (
            <div class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-scroll-tall`)}>
                <Markdown
                    {...markdownAttrs({
                        content: props.output,
                        components: {code: MarkdownCodeRenderer},
                        paragraphTag: 'div',
                        openLinksInNewTab: true,
                    })}
                />
            </div>
        )
    },
})

export default AgentMarkdownToolContent
