import {defineComponent, type PropType} from "vue";
import {classNames} from "@loncra/antdv";
import type {ListFileItem} from "../types.ts";
import {Space, Tag} from "antdv-next";
import {FileOutlined, FolderOutlined} from "@antdv-next/icons";
import AgentMarkdownToolContent from "./AgentMarkdownToolContent.tsx";
import type {AgentToolCallBlock} from "@loncra/chat-core";

function decodeToolOutput(output: string): string {
    let data = output.trim()
    if (data.startsWith('"')) {
        try {
            const parsed = JSON.parse(data)
            if (typeof parsed === 'string') {
                data = parsed
            }
        } catch {
            // 已经是普通文本
        }
    }
    return data.replace(/\\r\\n|\\n|\\r|\r\n|\r/g, '\n')
}

function parseByte(kind: string, raw?: string): number {
    if (kind !== 'FILE' || !raw) {
        return 0
    }
    const matched = raw.match(/(\d+)/)
    if (!matched) {
        return 0
    }
    const value = Number(matched[1])
    return Number.isFinite(value) ? value : 0
}

function parseListFileResult(output: string): ListFileItem[] {
    if (!output) {
        return []
    }

    const data = decodeToolOutput(output)
    const result: ListFileItem[] = []

    for (const line of data.split('\n')) {
        const text = line.trim()
        if (!text) {
            continue
        }

        const match = text.match(/^\[(FILE|DIR)\]\s+(.+?)(?:\s+\(([^)]+)\))?$/)
        if (!match) {
            continue
        }

        const kind = match[1] || 'UNKNOWN'
        result.push({
            type: kind,
            name: match[2] || ''.trim(),
            byte: parseByte(kind, match[3]),
        })
    }

    return result
}

const AgentListFileToolContent = defineComponent({
    name: 'LAgentListFileToolContent',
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
        const items = parseListFileResult(props.toolCallBlock.outputText || '')

        return () => (
            items.length > 0 ?
                <div class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-scroll-tall`)}>
                    <Space direction="vertical">
                        {items.map((result) => (
                            <Tag
                                variant="outlined"
                                color={result.type === 'FILE' ? 'success' : 'warning'}
                                v-slots={{
                                    icon: () => result.type === 'FILE' ? <FileOutlined/> : <FolderOutlined/>,
                                }}
                            >
                                {result.name}
                            </Tag>
                        ))}
                    </Space>
                </div>
                : <AgentMarkdownToolContent {...props}/>
        )
    }
})

export default AgentListFileToolContent