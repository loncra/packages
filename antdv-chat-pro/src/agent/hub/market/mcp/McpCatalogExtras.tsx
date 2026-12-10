import {defineComponent, h, type PropType, reactive, ref} from "vue";
import type {CatalogExtrasCxt} from "../../types.ts";
import type {UserMcpPluginInstallMetadata} from "@loncra/client";
import {setConfigValue} from "./mcpMarketKid.ts";
import McpPopoverAuthConfigButton from "./McpPopoverAuthConfigButton.tsx";
import {Button} from "antdv-next";
import {CheckOutlined} from "@antdv-next/icons";
import {catalogExtrasInstall} from "../../installGroupKinds.ts";
import useApp from "antdv-next/dist/app/useApp";

const McpCatalogExtras = defineComponent({
    name: 'LMcpCatalogExtras',
    props: {
        ctx:{type:Object as PropType<CatalogExtrasCxt>, required:true},
    },
    setup(props) {
        const {message} = useApp()
        const loading = ref<boolean>(false)
        const formModel = reactive(props.ctx.source.metadata as UserMcpPluginInstallMetadata)
        setConfigValue(formModel, props.ctx.pkg)
        async function save(){
            loading.value = true
            try {

                const result = await catalogExtrasInstall(
                    props.ctx
                )
                if (!result){
                    return
                }
                message.success(result.message)
            } finally {
                loading.value = false
            }
        }

        function renderExtrasButton(){
            return (
                <Button
                    size="small"
                    type="primary"
                    loading={loading.value}
                    onClick={save}>{loading.value ? null : h(CheckOutlined)}
                </Button>
            )
        }

        return () => (
            <McpPopoverAuthConfigButton
                formModel={formModel}
                showText={false}
                v-slots={{
                    extras:()=> renderExtrasButton()
                }}
            />
        )
    }
})

export default McpCatalogExtras