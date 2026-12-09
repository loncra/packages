import {type Component, computed} from 'vue'
import {AUTH_SERVER_OWNERSHIP} from '@loncra/client/auth'
import {useLocale} from "../../_util/useLocale.ts";
import {CloudServerOutlined, ShopOutlined} from "@antdv-next/icons";

export function ownershipIconOf(ownership: number): Component {
    return ownership === AUTH_SERVER_OWNERSHIP.ENTERPRISE ? ShopOutlined : CloudServerOutlined
}

export interface OwnershipOption {
    value: number
    label: string
    icon: Component
}

export function useOwnershipOptions(){
    const locale = useLocale('AgentHub')
    const options = computed<OwnershipOption[]>(() => [
        {
            value: AUTH_SERVER_OWNERSHIP.USER,
            label: locale.value.ownershipPersonal,
            icon: ownershipIconOf(AUTH_SERVER_OWNERSHIP.USER),
        },
        {
            value: AUTH_SERVER_OWNERSHIP.ENTERPRISE,
            label: locale.value.ownershipEnterprise,
            icon: ownershipIconOf(AUTH_SERVER_OWNERSHIP.ENTERPRISE),
        },
    ])

    function optionOf(ownership: number): OwnershipOption {
        return options.value.find((option) => option.value === ownership) ?? options.value[0]!
    }

    return {options, optionOf}
}
