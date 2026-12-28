import {defineComponent, type PropType} from 'vue'
import {classNames} from '@loncra/antdv'
import {Markdown, MarkdownCodeRenderer} from '@loncra/antdv-chat'
import {markdownAttrs} from '../../useAgentAssistantContent'
import type {AgentToolCallBlock} from "@loncra/chat-core";

const AgentMarkdownToolContent = defineComponent({
    name: 'LAgentMarkdownToolContent',
    inheritAttrs: false,
    props: {
        toolCallBlock: {type: Object as PropType<AgentToolCallBlock>, required: true},
        assistantMessageId: {type: String, default: ''},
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
                        content: props.toolCallBlock.outputText,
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
