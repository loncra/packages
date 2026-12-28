import {defineComponent, type PropType} from 'vue'
import {Space, Typography} from 'antdv-next'
import {parseJsonObject} from "../constants.ts";
import type {AgentToolCallBlock} from "@loncra/chat-core";

function parseTavilyMapResult(json: string | undefined): string[] {
    if (!json) {
        return []
    }
    const object = parseJsonObject(json)
    const results = object?.results
    return Array.isArray(results)
        ? results.filter((item): item is string => typeof item === 'string')
        : []
}

const AgentTavilyMapToolContent = defineComponent({
    name: 'LAgentTavilyMapToolContent',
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
        const results = parseTavilyMapResult(props.toolCallBlock.outputText) || []
        return () => (
            <Space orientation="vertical">
                {results.map((result:string) => (
                    <Typography.Link href={result} target="_blank">
                        {result}
                    </Typography.Link>
                 ))}
            </Space>
        )
    },
})

export default AgentTavilyMapToolContent
