import {defineComponent} from 'vue'
import {Space, Typography} from 'antdv-next'
import {parseJsonObject} from "../constants.ts";

function parseTavilyMapResult(json: string): string[] {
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
        const results = parseTavilyMapResult(props.output) || []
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
