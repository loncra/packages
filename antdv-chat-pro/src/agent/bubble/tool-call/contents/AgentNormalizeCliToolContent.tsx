import {defineComponent} from "vue";
import {classNames} from "@loncra/antdv";
import {Markdown, MarkdownCodeRenderer} from "@loncra/antdv-chat";
import {markdownAttrs} from "../../useAgentAssistantContent.ts";

const AgentNormalizeCliToolContent = defineComponent({
    name: 'LAgentNormalizeCliToolContent',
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
        const output = eval(props.output).replace(/\r\n?/g, '\n').trim()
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