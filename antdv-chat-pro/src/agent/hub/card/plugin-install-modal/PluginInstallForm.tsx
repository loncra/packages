import {computed, defineComponent, h, onMounted, type PropType, ref, type SlotsType} from "vue";
import {
    AI_SERVER_PLUGIN_INSTALL_SCOPE,
    type BasicPluginWorkspaceMetadata,
    getEnumValue,
    type IdNameValueMetadata,
    type IdValueMetadata,
    isEnumValue, type NameValueEnumMetadata,
    type PluginInstallStatusMetadata,
    type UserPluginRequestBody,
    YES_OR_NO_TYPE
} from "@loncra/client";
import {
    Button,
    Flex,
    type FormInstance,
    FormItem,
    Popconfirm,
    type RadioChangeEvent,
    RadioGroup,
    Space,
    Switch
} from "antdv-next";
import {useLocale} from "../../../../_util/useLocale.ts";
import {executeStatusTag, Form as LForm} from '@loncra/antdv-pro'
import {DeleteOutlined} from "@antdv-next/icons";
import {IdNameValueList} from "@loncra/antdv";
import {ownershipIconOf, useOwnershipOptions} from "../../useOwnershipOptions.ts";
import {AGENT_CONVERSATION_PREFIX} from "../../../conversation/style";
import {useConfig} from "antdv-next/config-provider/context";

const PluginInstallForm = defineComponent({
    name: 'LAgentHubPluginInstallForm',
    props: {
        workspaces: {type: Array as PropType<IdNameValueMetadata<NameValueEnumMetadata<string> | string>[]>, required: true},
        form: {type: Object as PropType<UserPluginRequestBody>, required: true},
        showOwnership:{type:Boolean, default:true},
        showAction:{type:Function as PropType<(form: UserPluginRequestBody) => boolean>},
        showActiveStatus:{type:Boolean, default:true},
    },
    emits: {
        uninstall: (_form: UserPluginRequestBody) => true,
        updateWorkspaces:(_selected:BasicPluginWorkspaceMetadata[], _packageId:number)=> true,
    },
    slots: Object as SlotsType<{
        workspaceItemExtra?: (_record: IdNameValueMetadata<unknown>, index: number, _form:UserPluginRequestBody) => unknown
        afterScope?: (form: UserPluginRequestBody) => unknown
        activeStatus?:(plugin:PluginInstallStatusMetadata, packageId:number) => unknown
    }>,
    setup(props, {emit, slots, expose}) {
        const locale = useLocale('AgentHub')
        const formRef = ref<FormInstance>()
        const {options} = useOwnershipOptions()
        const config = useConfig()

        expose({
            validate: () => formRef.value?.validate() ?? Promise.resolve(),
            clearValidate: () => formRef.value?.clearValidate?.(),
        })

        const workspaceRecords = computed(() =>
            props.workspaces
                .filter(w => isEnumValue(w.ownership, props.form.ownership))
        )

        const scopeOptions = computed(() => {
            if (workspaceRecords.value.length <= 0) {
                return []
            }
            return [
                {
                    value: AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL,
                    label: locale.value.workspaceScopeAll
                },
                {
                    value: AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED,
                    label: locale.value.workspaceScopeSpecific
                }
            ]
        })

        onMounted(() => {
            if (scopeOptions.value.length <= 0) {
                props.form.scope = AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL
            }
        })

        function renderOwnership() {
            if (!props.showOwnership) {
                return null
            }
            return (
                <FormItem
                    name="ownership"
                    label={locale.value.ownership}
                    layout="horizontal"
                    labelAlign="left"
                    labelCol={{flex: 'auto'}}
                    wrapperCol={{flex: 'auto'}}
                >
                    <Flex justify="flex-end">
                        <RadioGroup
                            value={getEnumValue(props.form.ownership)}
                            options={options.value.map(({value, label}) => ({value, label}))}
                            onChange={(e: RadioChangeEvent) => props.form.ownership = e.target.value as number}
                        />
                    </Flex>
                </FormItem>
            )
        }

        function renderStatus(metadata:PluginInstallStatusMetadata, packageId:number) {
            return (
                <Space>
                    {
                        props.showActiveStatus
                            ? slots.activeStatus ? slots.activeStatus(metadata, packageId) : executeStatusTag({executeStatus:metadata.status, exception:metadata.exception})
                            : null
                    }
                    <Switch
                        checked-children={locale.value.enable}
                        un-checked-children={locale.value.disable}
                        checked={isEnumValue(metadata.enabled, YES_OR_NO_TYPE.YES)}
                        onChange={(checked: boolean) => metadata.enabled = checked ? YES_OR_NO_TYPE.YES : YES_OR_NO_TYPE.NO}
                    />
                </Space>
            )
        }

        function renderActions() {
            if (!props.showAction?.(props.form)) {
                return null
            }

            return (
                <>
                {getEnumValue(props.form.scope) !== AI_SERVER_PLUGIN_INSTALL_SCOPE.SPECIFIED
                    ?
                    <>
                        <FormItem
                            name="status"
                            layout="horizontal"
                            labelAlign="left"
                            labelCol={{flex: 'auto'}}
                            wrapperCol={{flex: 'auto'}}
                            label={locale.value.status}
                        >
                            <Flex justify="flex-end">
                                {renderStatus(props.form, props.form.packageId)}
                            </Flex>
                        </FormItem>
                    </>
                    : null
                }
                    <FormItem
                        name="uninstall"
                        label={locale.value.uninstallPlugin}
                        layout="horizontal"
                        labelAlign="left"
                        labelCol={{flex: 'auto'}}
                        wrapperCol={{flex: 'auto'}}
                    >
                        <Flex justify="flex-end">
                            <Popconfirm
                                title={locale.value.uninstallConfirmTitle}
                                onConfirm={() => emit('uninstall', props.form)}
                            >
                                <Button
                                    danger
                                    size="small"
                                    v-slots={{icon: () => <DeleteOutlined/>}}
                                >
                                    {locale.value.uninstall}
                                </Button>
                            </Popconfirm>
                        </Flex>
                    </FormItem>
                </>
            )
        }

        function renderWorkspacesExtra(item: IdNameValueMetadata<unknown>, index: number) {

            const formField = props.form.workspaces?.find(s => s.id === item.id && getEnumValue(s.value) === item.value)

            return (
                <Space>
                    {slots.workspaceItemExtra?.(item, index, props.form)}
                    {formField?.enabled !== undefined && props.showAction?.(props.form) ? renderStatus(formField, props.form.packageId) : null}
                </Space>
            )
        }

        function renderWorkspaces() {
            if (getEnumValue(props.form.scope) === AI_SERVER_PLUGIN_INSTALL_SCOPE.ALL) {
                return null
            }
            if (workspaceRecords.value.length <= 0) {
                return null
            }

            const prefixCls = computed(() => config.value.getPrefixCls('agent-conversation', AGENT_CONVERSATION_PREFIX))
            function updateWorkspace(items:IdValueMetadata<string, unknown, unknown>[]) {
                props.form.workspaces = items.map(i => ({...i} as BasicPluginWorkspaceMetadata))
                emit("updateWorkspaces", props.form.workspaces, props.form.packageId)
            }
            return (
                <FormItem
                    name="workspaces"
                    label={locale.value.workspace}
                    rules={[{required: true}]}
                >

                    <IdNameValueList
                        value={props.form.workspaces}
                        //compare={(option: IdValueMetadata<string, unknown, unknown>, value: IdValueMetadata<string, unknown, unknown>) => option.id === value.id && getEnumValue(option.value) === getEnumValue(value.value)}
                        options={workspaceRecords.value}
                        onUpdate:value={updateWorkspace}
                        v-slots={{
                            icon: (item: IdNameValueMetadata<unknown>) => h(ownershipIconOf(getEnumValue(props.form.ownership as number)),{class:`${prefixCls.value}-${item.tone}`}),
                            extra: (item: IdNameValueMetadata<unknown>, index: number) => renderWorkspacesExtra(item, index)
                        }}
                    />
                </FormItem>
            )
        }

        function renderScope() {
            if (scopeOptions.value.length <= 0) {
                return null;
            }
            return (
                <FormItem
                    name="workspaceScope"
                    label={locale.value.workspaceScope}
                    layout="horizontal"
                    labelAlign="left"
                    labelCol={{flex: 'auto'}}
                    wrapperCol={{flex: 'auto'}}
                >
                    <Flex justify="flex-end">
                        <RadioGroup
                            value={getEnumValue(props.form.scope)}
                            options={scopeOptions.value}
                            onChange={(e: RadioChangeEvent) => props.form.scope = e.target.value}
                        />
                    </Flex>
                </FormItem>
            )
        }

        return () => (
            <LForm ref={formRef} model={props.form} colon={false}>
                {renderOwnership()}
                {renderScope()}
                {renderActions()}
                {renderWorkspaces()}
                {slots.afterScope?.(props.form)}
            </LForm>
        )
    }
})

export default PluginInstallForm
