import {defineComponent, type PropType} from "vue";
import type {UserUpdatePolicyPluginInstallMetadata} from "@loncra/client";
import {ensureReleases, releaseOptionsOf} from "../useSkillReleases.ts";
import {VERSION_SELECT_VARIANT, VersionSelect, type VersionSelectVariant} from "@loncra/antdv";

const SkillVersionSelect = defineComponent({
    name: 'LSkillVersionSelect',
    props: {
        metadata:{type:Object as PropType<UserUpdatePolicyPluginInstallMetadata>},
        skillId:{type:Number, required:true},
        readOnly:{type:Boolean, default:false},
        variant:{type:String as PropType<VersionSelectVariant>, default:VERSION_SELECT_VARIANT.DEFAULT},
        disabled:{type:Boolean, default:false},
        loading:{type:Boolean, default:false}
    },
    emits: ['change', 'upgrade'],
    setup(props,{emit}) {
        void ensureReleases(props.skillId)
        return () => (
            <VersionSelect
                disabled={!props.metadata || props.disabled}
                readOnly={props.readOnly}
                variant={props.variant}
                loading={props.loading}
                value={props?.metadata!.releaseVersion}
                options={releaseOptionsOf(props.skillId)}
                onUpdate:value={(version: string) => emit("change",version)}
                onUpgrade={(latest: string) => emit("upgrade",latest)}
            />
        )
    }
})

export default SkillVersionSelect