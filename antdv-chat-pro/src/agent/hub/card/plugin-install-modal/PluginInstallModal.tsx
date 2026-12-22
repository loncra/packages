import {computed, defineComponent, h, onMounted, type PropType, ref, type SlotsType, toRef, type VNode} from 'vue'
import {Badge, type FormInstance, Modal, Space, Spin, Tabs} from 'antdv-next'
import {fillLocale} from '@loncra/antdv'
import {
    type BasicPluginWorkspaceMetadata,
    type PluginInstallMetadata,
    type PluginInstallStatusMetadata,
    type UserPluginInstallResponseBody,
    type UserPluginRequestBody,
} from '@loncra/client/ai'
import {useLocale} from '../../../../_util/useLocale'
import InstallModalFooter from './InstallModalFooter'
import type {PluginAfterScopeSlotCtx, PluginInstallModalVariant, PluginWorkspaceExtraSlotCtx} from '../../types'
import {PLUGIN_INSTALL_MODAL_VARIANT_VALUE} from "../../constants.ts";
import {
    AUTH_SERVER_OWNERSHIP,
    getEnumValue,
    type IdNameValueMetadata,
    type NameValueEnumMetadata
} from "@loncra/client";
import PluginInstallForm from "./PluginInstallForm.tsx";
import {useOwnershipOptions} from "../../useOwnershipOptions.ts";
import {usePluginInstallModal} from "./usePluginInstallModal.ts";

const PluginInstallModal = defineComponent({
    name: 'LAgentHubPluginInstallModal',
    props: {
        open: {type: Boolean, required: true},
        title: {type: String, required: true},
        variant: {
            type: String as PropType<PluginInstallModalVariant>,
            default: PLUGIN_INSTALL_MODAL_VARIANT_VALUE.MANAGE
        },
        showActiveStatus:{type:Boolean, default:true},
        showAction:{type:Function as PropType<(form: UserPluginRequestBody) => boolean>},
        manageBadge: {type: Function as PropType<(form: UserPluginRequestBody) => boolean>},
        forms: {type: Object as PropType<UserPluginRequestBody[]>, required: true},
        workspaces: {type: Array as PropType<IdNameValueMetadata<NameValueEnumMetadata<string> | string>[]>, default: () => []},
        preSubmitForm:{
            type:Function as PropType<(form: UserPluginRequestBody) => void>,
            default:undefined
        },
    },
    emits: {
        'update:open': (_open: boolean) => true,
        installed: (_result: UserPluginInstallResponseBody[]) => true,
        uninstalled: (_event: PluginInstallMetadata) => true,
        updateWorkspaces:(_selected: BasicPluginWorkspaceMetadata[], _packageId: number) => true,
    },
    slots: Object as SlotsType<{
        afterFormScope?: (ctx: PluginAfterScopeSlotCtx) => unknown
        formActiveStatus?:(plugin:PluginInstallStatusMetadata, packageId:number) => unknown
        workspaceItemExtra?: (ctx: PluginWorkspaceExtraSlotCtx) => unknown
    }>,
    setup(props, {emit, slots}) {
        const locale = useLocale('AgentHub')
        const {registerFormRef, spinning, install, uninstall} = usePluginInstallModal({
            forms:toRef(props, 'forms'),
            preSubmitForm:props.preSubmitForm,
            onInstalled:(result:UserPluginInstallResponseBody[]) => {
                emit('installed', result)
                emit('update:open', false)
            },
            onUninstalled:(form:PluginInstallMetadata) => {
                emit('uninstalled', form)
                emit('update:open', false)
            }
        })

        const showOwnership = ref(false)
        const {optionOf} = useOwnershipOptions()

        onMounted(() => {

            if (props.variant === PLUGIN_INSTALL_MODAL_VARIANT_VALUE.INSTALL) {
                const [first] = props.forms
                if (first == null) {
                    return null
                }
                showOwnership.value = first.ownership === undefined
                if(showOwnership.value) {
                    first.ownership = AUTH_SERVER_OWNERSHIP.USER
                }
            }
        })

        function renderMangeVariant() {
            const items = computed(() => {
                const tabs: { key: string, label: string, icon: VNode, badge: boolean }[] = props.forms
                    .map((form) => {
                        const option = optionOf(getEnumValue(form.ownership as number))
                        return {
                            key: String(option.value),
                            label: option.label,
                            icon: h(option.icon),
                            badge: props.manageBadge?.(form) || false,
                        }
                    })
                return tabs.map((item) => ({
                    ...item,
                    label: (
                        <Badge dot={item.badge} offset={[4, 0]}>
                            <Space>
                                <span>{item.label}</span>
                            </Space>
                        </Badge>
                    ),
                }))
            })
            return(
                <Tabs
                    size="small"
                    items={items.value}
                    v-slots={{
                        contentRender: (item: {key: string, index:number}) => {
                            const form = props.forms[item.index]
                            return form ? renderFormBody(form, false) : null
                        }
                    }}
                />
            )
        }

        function renderForm() {

            if (props.variant === PLUGIN_INSTALL_MODAL_VARIANT_VALUE.MANAGE) {
                return renderMangeVariant()
            } else if (props.variant === PLUGIN_INSTALL_MODAL_VARIANT_VALUE.INSTALL){
                const [first] = props.forms
                if (first == null) {
                    return null
                }
                return renderFormBody(first, showOwnership.value)
            }

            return null
        }

        function renderFormBody(body: UserPluginRequestBody, showOwnership:boolean): unknown {
            return (
                <PluginInstallForm
                    form={body}
                    ref={(instance: unknown) => registerFormRef(instance as FormInstance)}
                    workspaces={props.workspaces}
                    showAction={props.showAction}
                    showOwnership={showOwnership}
                    showActiveStatus={props.showActiveStatus}
                    onUninstall={(form:UserPluginRequestBody) => uninstall(form)}
                    onUpdateWorkspaces={(selected:BasicPluginWorkspaceMetadata[], packageId:number) => emit('updateWorkspaces', selected, packageId)}
                    v-slots={{
                        workspaceItemExtra:(record: IdNameValueMetadata<unknown>, index: number, form:UserPluginRequestBody) => slots.workspaceItemExtra?.({
                            workspace:record,
                            variant:props.variant,
                            index,
                            form
                        }),
                        activeStatus:(plugin:PluginInstallStatusMetadata, packageId:number) => slots.formActiveStatus?.(plugin, packageId),
                        afterScope: (form: UserPluginRequestBody) => slots.afterFormScope?.({
                            form,
                            variant:props.variant,
                            submit: () => install()
                        })
                    }}
                >

                </PluginInstallForm>

            )
        }

        return () => (
            <Modal
                open={props.open}
                title={fillLocale(locale.value.installTitle, {name: props.title ?? ''})}
                footer={null}
                mask={{closable: false}}
                width={{xs: '80%', sm: '70%', md: '60%', lg: '60%', xl: '60%', xxl: '60%'}}
                destroyOnHidden
                onCancel={() => emit('update:open', false)}
            >
                <Spin spinning={spinning.value}>
                    {renderForm()}
                    <InstallModalFooter
                        variant={props.variant}
                        spinning={spinning.value}
                        onOk={() => void install()}
                        onClose={() => emit('update:open', false)}
                    />
                </Spin>
            </Modal>
        )
    },
})

export default PluginInstallModal
