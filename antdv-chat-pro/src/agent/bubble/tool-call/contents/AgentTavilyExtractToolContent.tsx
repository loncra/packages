import {defineComponent, type PropType} from 'vue'
import {Popover, Space, Typography} from 'antdv-next'
import {classNames} from '@loncra/antdv'
import {Markdown, MarkdownCodeRenderer} from '@loncra/antdv-chat'
import {markdownAttrs} from '../../useAgentAssistantContent'
import type {TavilyExtractItem} from '../types'
import {parseJsonObject} from "../constants.ts";
import type {AgentToolCallBlock} from "@loncra/chat-core";

function parseTavilyExtractResult(json: string | undefined): TavilyExtractItem[] | undefined {
    if (!json) {
        return undefined
    }
    const object = parseJsonObject(json)
    if (!object || !Array.isArray(object.results)) {
        return undefined
    }
    return object.results.flatMap((item) => {
        if (!item || typeof item !== 'object') {
            return []
        }
        const record = item as Record<string, unknown>
        return [{
            url: String(record.url ?? ''),
            title: String(record.title ?? ''),
            raw_content: typeof record.raw_content === 'string' ? record.raw_content : undefined,
        }]
    })
}


const AgentTavilyExtractToolContent = defineComponent({
    name: 'LAgentTavilyExtractToolContent',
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
        const results = parseTavilyExtractResult(props.toolCallBlock.outputText) || []
        return () => (
            <Space orientation="vertical">
                {results.map((result) => (
                    <Popover
                        key={result.url}
                        title={result.title}
                        v-slots={{
                            content: () => result.raw_content
                                ? (
                                    <div class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-extract-content`)}>
                                        <Markdown
                                            {...markdownAttrs({
                                                content: result.raw_content,
                                                components: {code: MarkdownCodeRenderer},
                                                paragraphTag: 'div',
                                                openLinksInNewTab: true,
                                            })}
                                        />
                                    </div>
                                )
                                : null,
                        }}
                    >
                        <Typography.Link href={result.url} target="_blank">
                            {result.title}
                        </Typography.Link>
                    </Popover>
                ))}
            </Space>
        )
    },
})

export default AgentTavilyExtractToolContent
