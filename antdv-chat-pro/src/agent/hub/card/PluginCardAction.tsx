import {defineComponent, h, type PropType} from 'vue'
import {Badge, Button, Space, Tooltip} from 'antdv-next'
import {DownloadOutlined, SettingOutlined} from '@antdv-next/icons'
import {type PluginPackageMetadata, type UserPluginInstallResponseBody,} from '@loncra/client/ai'
import {useLocale} from '../../../_util/useLocale'
import {AUTH_SERVER_OWNERSHIP, AuthServerService} from '@loncra/client/auth'
import {findUserInstall, isUpgradePending,} from '../installGroupKinds'
import type {Self} from '../../types'
import {isEnumValue} from "@loncra/client";
import {ownershipIconOf} from "../useOwnershipOptions.ts";

const PluginCardAction = defineComponent({
    name: 'LAgentHubPluginCardAction',
    props: {
        record: {type: Object as PropType<PluginPackageMetadata>, required: true},
        installs: {type: Array as PropType<UserPluginInstallResponseBody[]>, default: () => []},
        self: {type: Object as PropType<Self>, default: undefined},
    },
    emits: {
        install: (_record: PluginPackageMetadata, _ownership?: number) => true,
        manage: (_record: PluginPackageMetadata) => true,
    },
    setup(props, {emit}) {
        const locale = useLocale('AgentHub')
        let ownership:number
        if (!AuthServerService.isEnterpriseOwner(props.self)) {
            ownership = AUTH_SERVER_OWNERSHIP.USER
        }
        function renderInstallButton() {
            return (
                <Tooltip title={locale.value.install}>
                    <Button
                        size="small"
                        type="primary"
                        onClick={() => emit('install', props.record, ownership)}
                        v-slots={{icon: () => <DownloadOutlined/>}}
                    >
                        {locale.value.install}
                    </Button>
                </Tooltip>
            )
        }

        function renderManageButton() {
            return (
                <Badge dot={isUpgradePending(props.installs, props.record)}>
                    <Button
                        size="small"
                        onClick={() => emit('manage', props.record)}
                        v-slots={{icon: () => <SettingOutlined/>}}>
                        {locale.value.manage}
                    </Button>
                </Badge>
            )
        }

        function renderOwnershipButton(ownership: number) {
            const userInstalls = findUserInstall(props.installs, props.record)
            if (userInstalls.some(s => isEnumValue(s.install.ownership, ownership))) {
                return null
            }
            const personal = ownership === AUTH_SERVER_OWNERSHIP.USER

            if (!personal && !AuthServerService.isEnterpriseOwner(props.self)) {
                return null
            }
            return (
                <Button
                    size="small"
                    onClick={() => emit('install', props.record, ownership)}
                    v-slots={{icon: () => h(ownershipIconOf(ownership))}}
                >
                    {personal ? locale.value.installForPersonal : locale.value.installForEnterprise}
                </Button>
            )
        }

        return () => {
            const userInstalls = findUserInstall(props.installs, props.record)
            if (userInstalls.length <= 0) {
                return renderInstallButton()
            }

            return (
                <Space align="center">
                    {renderOwnershipButton(AUTH_SERVER_OWNERSHIP.USER)}
                    {renderOwnershipButton(AUTH_SERVER_OWNERSHIP.ENTERPRISE)}
                    {renderManageButton()}
                </Space>
            )
        }
    },
})

export default PluginCardAction
