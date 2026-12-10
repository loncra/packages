import {defineComponent, type PropType, ref} from "vue";
import {type UserUpdatePolicyPluginInstallMetadata} from "@loncra/client";
import type {CatalogExtrasCxt} from "../../types.ts";
import SkillVersionSelect from "./SkillVersionSelect.tsx";
import {VERSION_SELECT_VARIANT} from "@loncra/antdv";
import useApp from "antdv-next/dist/app/useApp";
import {catalogExtrasInstall} from "../../installGroupKinds.ts";

const SkillCatalogExtras = defineComponent({
    name: 'LSkillCatalogExtras',
    props: {
        ctx:{type:Object as PropType<CatalogExtrasCxt>, required:true},
    },
    setup(props,{emit}) {
        const metadata = props.ctx.source.metadata as UserUpdatePolicyPluginInstallMetadata
        const disabled = ref<boolean>(false)
        const ctx = props.ctx
        const {message} = useApp()
        async function onUpgrade(latest: string){
            disabled.value = true
            try {
                const result = await catalogExtrasInstall(
                    ctx,
                    (source) => (source as UserUpdatePolicyPluginInstallMetadata).releaseVersion = latest
                )
                if (!result){
                    return
                }
                message.success(result.message)
            } finally {
                disabled.value = false
            }
        }

        return () => (
            <SkillVersionSelect
                metadata={metadata}
                skillId={ctx.pkg.id as number}
                disabled={disabled.value}
                readOnly={true}
                variant={VERSION_SELECT_VARIANT.MINI}
                onUpgrade={onUpgrade}
            />
        )
    }
})

export default SkillCatalogExtras