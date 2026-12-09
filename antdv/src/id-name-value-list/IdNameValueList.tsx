import {computed, defineComponent, type PropType, type Ref, type SlotsType} from 'vue'
import {Checkbox, Flex, Typography} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames, useFormItemTrigger, useTwoWayModel} from '@loncra/antdv'
import {getEnumValue, type IdNameValueMetadata, type IdValueMetadata} from '@loncra/client/commons'
import useStyle, {ID_NAME_VALUE_LIST_PREFIX} from './style'

const IdNameValueList = defineComponent({
    name: 'LIdNameValueList',
    props: {
        options: {type: Array as PropType<IdNameValueMetadata<unknown>[]>, default: () => []},
        value: {type: Array as PropType<IdValueMetadata<string, unknown, unknown>[]>, default: () => []},
        disabled: {type: Boolean, default: false},
        prefixCls: {type: String},
        rootClass: {type: String},
        getId: {
            type: Function as PropType<(option: IdValueMetadata<string,unknown, unknown>) => string>,
            default: (option: IdValueMetadata<string,unknown, unknown>) => option.id + ":" + getEnumValue(option.value)
        }
    },
    emits: {
        'update:value': (_value: IdValueMetadata<string, unknown, unknown>[]) => true,
        change: (_value: IdValueMetadata<string, unknown, unknown>[]) => true,
    },
    slots: Object as SlotsType<{
        icon?: (item: IdNameValueMetadata<unknown>) => unknown
        extra?: (item: IdNameValueMetadata<unknown>, index: number) => unknown
    }>,
    setup(props, {attrs, emit, slots}) {
        const modelValue = useTwoWayModel(props, 'value', emit) as unknown as Ref<IdValueMetadata<string, unknown, unknown>[]>
        const config = useConfig()
        const prefixCls = computed(() => config.value.getPrefixCls('id-name-value-list', props.prefixCls ?? ID_NAME_VALUE_LIST_PREFIX))
        const [hashId, cssVarCls] = useStyle(prefixCls)
        useFormItemTrigger(() => modelValue.value)

        function toggle(item: IdNameValueMetadata<unknown>, checked: boolean): void {
            const selected = props.options.find((o) => props.getId(o) === props.getId(item))
            if (selected == null) {
                return
            }
            const current = modelValue.value ?? []
            const next = checked
                ? [...current, {...item}]
                : current.filter((o) => props.getId(o) !== props.getId(item))
            modelValue.value = next
            emit('change', next)
        }

        return () => {
            const {class: attrClass, style: attrStyle, ...rest} = attrs
            const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value, props.rootClass, attrClass)
            return (
                <Flex vertical gap="small" class={rootClass} style={attrStyle} {...rest}>
                    {props.options.map((item, index) => {
                        return (
                            <Flex key={props.getId(item)} align="center" justify="space-between" gap="small">
                                <Checkbox
                                    class={classNames(hashId.value, cssVarCls.value, `${prefixCls.value}-checkbox`)}
                                    checked={modelValue.value.some((o) => props.getId(o) === props.getId(item))}
                                    disabled={props.disabled}
                                    onChange={(e: { target: { checked: boolean } }) => toggle(item, e.target.checked)}
                                >
                                    <Flex align="center" gap="small" class={classNames(hashId.value, cssVarCls.value, `${prefixCls.value}-label`)}>
                                        {slots.icon?.(item)}
                                        <Typography.Text ellipsis>{item.name}</Typography.Text>
                                    </Flex>
                                </Checkbox>
                                {slots.extra?.(item, index)}
                            </Flex>
                        )
                    })}
                </Flex>
            )
        }
    },
})

export default IdNameValueList
