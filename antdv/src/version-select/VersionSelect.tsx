import {computed, defineComponent, onMounted, type PropType} from 'vue'
import type {SelectProps} from 'antdv-next'
import {Badge, Button, Select, SpaceAddon, SpaceCompact, Tooltip, Typography} from 'antdv-next'
import {ArrowUpOutlined} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames} from '../_util/classNames'
import {useFormItemTrigger} from '../_util/useFormItemTrigger'
import {useLocale} from '../_util/context/useLocale'
import {pickLatest} from './versionSelectKinds'
import useStyle from './style'
import type {VersionSelectClasses, VersionSelectStyles, VersionSelectVariant} from './types'
import {DEFAULT_SEPARATOR, VERSION_SELECT_VARIANT} from "./constants.ts";

const VersionSelect = defineComponent({
    name: 'LVersionSelect',
    inheritAttrs: false,
    props: {
        value: {type: String},
        options: {type: Array as PropType<SelectProps['options']>, default: () => []},
        disabled: {type: Boolean, default:false},
        loading: {type:Boolean, default:false},
        readOnly:{type:Boolean, default:false},
        separator: {type: String, default: DEFAULT_SEPARATOR},
        prefixCls: {type: String},
        rootClass: {type: String},
        variant:{type:String as PropType<VersionSelectVariant>, default:VERSION_SELECT_VARIANT.DEFAULT},
        classes: {type: Object as PropType<VersionSelectClasses>},
        styles: {type: Object as PropType<VersionSelectStyles>},
    },
    emits: ['update:value', 'change', 'upgrade'],
    setup(props, {attrs, emit}) {
        const locale = useLocale('VersionSelect')
        useFormItemTrigger(() => props.value)
        const config = useConfig()
        const prefixCls = computed(() =>
            config.value.getPrefixCls('version-select', props.prefixCls ?? 'loncra-version-select'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)

        const latest = computed(() => pickLatest(props.options))
        const outdated = computed(() =>
            props.value != null && latest.value != null && props.value !== latest.value,
        )

        onMounted(()=>{
            if (props.value || !latest) {
                return
            }
            emit('update:value', latest.value)
        })

        function onChange(value: string): void {
            emit('update:value', value)
            emit('change', value)
        }

        function onUpgrade(): void {
            if (!latest.value) {
                return
            }
            emit('update:value', latest.value)
            emit('upgrade', latest.value)
        }

        function renderUpgradeButton() {
            if (!latest.value || !outdated.value) {
                return null
            }
            return (
                <Tooltip title={locale.value.upgrade + (props.variant !== VERSION_SELECT_VARIANT.DEFAULT ? ` (${latest.value})` : '')}>
                    <Button
                        size="small"
                        disabled={props.disabled || props.loading}
                        onClick={onUpgrade}
                        loading={props.loading}
                        class={classNames(hashId.value, `${prefixCls.value}-upgrade`, props.classes?.upgrade)}
                        style={props.styles?.upgrade}
                        v-slots={{icon: () => <ArrowUpOutlined/>}}
                    />
                </Tooltip>
            )
        }

        function renderSelect(reset:Record<string, unknown>) {
            if (props.readOnly) {
                return (
                    <SpaceAddon>
                        <Typography.Text type="secondary">{props.value || latest.value}</Typography.Text>
                    </SpaceAddon>
                )
            } else {
                return (
                    <Select
                        value={props.value || latest.value}
                        disabled={props.disabled}
                        size="small"
                        classes={props.classes?.select}
                        options={props.options}
                        onChange={onChange}
                        {...reset}
                    />
                )
            }
        }

        function renderSeparator() {
            if (props.variant !== VERSION_SELECT_VARIANT.DEFAULT || !outdated.value) {
                return null
            }
            return (
                <>
                    <SpaceAddon>{props.separator}</SpaceAddon>
                    <SpaceAddon>
                        <Typography.Text
                            type="warning"
                            class={classNames(hashId.value, `${prefixCls.value}-latest`, props.classes?.latest)}
                            style={props.styles?.latest}
                        >
                            {latest.value}
                        </Typography.Text>
                    </SpaceAddon>
                </>
            )
        }

        return () => {

            const {class: attrClass, style: attrStyle, ...reset} = attrs
            const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value, props.rootClass, attrClass)
            return (
                <Badge dot={outdated.value} class={rootClass} style={attrStyle} {...reset}>
                    {
                        props.variant === VERSION_SELECT_VARIANT.DEFAULT ?
                            <SpaceCompact>
                                {renderSelect(reset)}
                                {renderSeparator()}
                                {renderUpgradeButton()}
                            </SpaceCompact>
                            : renderUpgradeButton()
                    }
                </Badge>
            )
        }
    },
})

export default VersionSelect
