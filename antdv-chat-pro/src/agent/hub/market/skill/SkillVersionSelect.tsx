import {defineComponent, type PropType} from "vue";
import type {UserUpdatePolicyPluginInstallMetadata} from "@loncra/client";
import {ensureReleases, releaseOptionsOf} from "../useSkillReleases.ts";
import {VersionSelect} from "@loncra/antdv";

const SkillVersionSelect = defineComponent({
    name: 'LSkillVersionSelect',
    props: {
        metadata:{type:Object as PropType<UserUpdatePolicyPluginInstallMetadata>},
        skillId:{type:Number, required:true}
    },
    emits: ['change', 'upgrade'],
    setup(props,{emit}) {
        void ensureReleases(props.skillId)
        return () => (
            <VersionSelect
                disabled={!props.metadata}
                value={props.metadata!.releaseVersion}
                options={releaseOptionsOf(props.skillId)}
                onUpdate:value={(version: string) => emit("change",version)}
                onUpgrade={(latest: string) => emit("upgrade",latest)}
            />
        )
    }
})

export default SkillVersionSelect