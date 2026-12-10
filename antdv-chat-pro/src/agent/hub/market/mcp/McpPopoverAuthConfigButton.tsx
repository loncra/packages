import {computed, defineComponent, type PropType, ref} from "vue";
import {Form as LForm} from "@loncra/antdv-pro";
import {classNames, type KeyValueRowProp, KeyValueTable} from "@loncra/antdv";
import {Button, Popover} from "antdv-next";
import {NoStyleItemContextProvider} from "antdv-next/dist/form/context";
import {SettingOutlined} from "@antdv-next/icons";
import {useLocale} from "../../../../_util/useLocale.ts";
import useStyle, {AGENT_HUB_MARKET_MCP_PREFIX} from "./style";
import {useConfig} from "antdv-next/config-provider/context";
import type {UserMcpPluginInstallMetadata} from "@loncra/client";

const McpPopoverAuthConfigButton = defineComponent({
    name: 'LMcpPopoverAuthConfigButton',
    props: {
        formModel:{type:Object as PropType<UserMcpPluginInstallMetadata>, required:true},
        showText:{type:Boolean, default:true}
    },
    setup(props,{slots}) {
        const locale = useLocale('AgentHub')
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-market-mcp', AGENT_HUB_MARKET_MCP_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        const hasError = ref(false)
        const rows = props.formModel.config as KeyValueRowProp[]

        function onFieldsChange(_changed: {errors?: unknown[]}[], all: {errors?: unknown[]}[]) {
            hasError.value = all.some((field) => (field.errors?.length ?? 0) > 0)
        }

        return() => {
            const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value)
            return (
                <Popover
                    trigger="click"
                    class={rootClass}
                    classes={{content:`${prefixCls.value}-workspace-popover-content`}}
                    v-slots={{
                        content: () => (
                            <NoStyleItemContextProvider value={() => {}}>
                                <LForm model={props.formModel} colon={false} onFieldsChange={onFieldsChange}>
                                    <KeyValueTable
                                        title={locale.value.auth}
                                        formItemNamePrefix={["config"]}
                                        value={rows}
                                        v-slots={{
                                            extras:()=> slots.extras?.()
                                        }}
                                    />
                                </LForm>

                            </NoStyleItemContextProvider>
                        )
                    }}
                >
                    <Button
                        size="small"
                        danger={hasError.value}
                        v-slots={{icon: () => <SettingOutlined/>}}
                    >
                        {props.showText ? locale.value.manage : null}
                    </Button>
                </Popover>
            )
        }
    }
})

export default McpPopoverAuthConfigButton