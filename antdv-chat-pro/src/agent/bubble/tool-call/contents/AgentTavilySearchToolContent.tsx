import {defineComponent, type PropType} from 'vue'
import {Avatar} from 'antdv-next'
import {classNames} from '@loncra/antdv'
import {Sources} from '@antdv-next/x'
import type {TavilySearchSourceConfig} from '../types'
import {parseJsonObject} from "../constants.ts";
import type {AgentToolCallBlock} from "@loncra/chat-core";

function parseTavilySearchSource(json: string | undefined): TavilySearchSourceConfig | undefined {
    if (!json) {
        return undefined
    }
    const object = parseJsonObject(json)
    if (!object || !Array.isArray(object.results)) {
        return undefined
    }
    return {
        title: typeof object.query === 'string' ? object.query : undefined,
        status: object.status,
        items: object.results.map((item) => {
            const record = item && typeof item === 'object' ? item as Record<string, unknown> : {}
            return {
                title: String(record.title ?? ''),
                //description: String(record.content ?? ''),
                icon: <Avatar size="small" src={item.favicon}/>,
                url: String(record.url ?? ''),
            }
        }),
    }
}

const AgentTavilySearchToolContent = defineComponent({
    name: 'LAgentTavilySearchToolContent',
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
        const source = parseTavilySearchSource(props.toolCallBlock.outputText)
        return () => (
            <div class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-scroll-tall`)}>
                <Sources
                    {...source}
                    expandIconPosition="end"
                    /*v-slots={{
                        iconRender: ({item}: {item: {favicon?: string}}) => (
                            <Avatar size="small" src={item.favicon}/>
                        ),
                    }}*/
                />
            </div>
        )
    }
})

export default AgentTavilySearchToolContent
