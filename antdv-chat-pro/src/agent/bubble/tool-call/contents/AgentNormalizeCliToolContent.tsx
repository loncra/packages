import {defineComponent, type PropType} from "vue";
import {classNames} from "@loncra/antdv";
import {Markdown, MarkdownCodeRenderer} from "@loncra/antdv-chat";
import {markdownAttrs} from "../../useAgentAssistantContent.ts";
import type {AgentToolCallBlock} from "@loncra/chat-core";

const AgentNormalizeCliToolContent = defineComponent({
    name: 'LAgentNormalizeCliToolContent',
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
        const output = (props.toolCallBlock.outputText || '').replace(/\r\n?/g, '\n').trim()
        return () => (
            <div class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-scroll-tall`)}>
                <Markdown
                    {...markdownAttrs({
                        content: output,
                        components: {code: MarkdownCodeRenderer},
                        paragraphTag: 'div',
                        openLinksInNewTab: true,
                    })}
                />
            </div>
        )
    }
})

export default AgentNormalizeCliToolContent