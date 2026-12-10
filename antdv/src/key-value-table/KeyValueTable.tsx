import {computed, defineComponent, h, type PropType} from 'vue'
import {
    Button,
    Flex,
    FormItem,
    Input,
    Select,
    Space,
    SpaceCompact,
    Table,
    type TableColumnType,
    useFormInstance,
} from 'antdv-next'
import {CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined, PlusOutlined} from '@antdv-next/icons'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import TooltipValidationFormItem from '../tooltip-validation-form-item'
import {classNames} from '../_util/classNames'
import {useLocale} from '../_util/context/useLocale'
import {KEY_VALUE_COLUMNS, TABLE_SCROLL_Y} from './constants'
import {useKeyValueTable} from './useKeyValueTable'
import type {KeyValueColumnConfig, KeyValueRow, KeyValueRowProp, KeyValueTableProps} from './types'
import useStyle from './style'
import {readRowField, writeRowField} from "./keyValueTableKinds.ts";

interface ValueControlOptions {
    multipleValue: boolean
    valueField: string
    classes?: KeyValueTableProps['classes']
    styles?: KeyValueTableProps['styles']
    prefixCls: string
}

function renderValueControl(
    record: KeyValueRowProp,
    current: string | string[] | undefined,
    options: ValueControlOptions,
) {
    return options.multipleValue ? (
        <Select
            mode="tags"
            class={`${options.prefixCls}-value-select`}
            classes={options.classes?.valueSelect}
            styles={options.styles?.valueSelect}
            {...record.valueProp?.props || {maxTagCount:"responsive"}}
            value={Array.isArray(current) ? current : current ? [current] : []}
            onUpdate:value={(value) => writeRowField(record, options.valueField, Array.isArray(value) ? value.map(String) : [])}
        />
    ) : (
        <Input
            classes={options.classes?.valueInput}
            styles={options.styles?.valueInput}
            {...record.valueProp?.props || {}}
            value={current as string}
            onUpdate:value={(value: string) => writeRowField(record, options.valueField, value)}
        />
    )
}

const KeyValueTable = defineComponent({
    name: 'LKeyValueTable',
    inheritAttrs: false,
    props: {
        value: {
            type: Array as () => KeyValueRowProp[],
            default: () => [],
        },
        formItemNamePrefix: {
            type: Array as () => string[],
            default: () => [],
        },
        title: String,
        multipleValue: {
            type: Boolean,
            default: false,
        },
        addable: {
            type: Boolean,
            default: true,
        },
        editable: {
            type:Boolean,
            default:true
        },
        keyProp:{
            type:Object as PropType<KeyValueColumnConfig>,
            default:KEY_VALUE_COLUMNS.key
        },
        valueProp:{
            type:Object as PropType<KeyValueColumnConfig>,
            default:KEY_VALUE_COLUMNS.value
        },
        prefixCls: String,
        rootClass: String,
        classes: {
            type: Object as PropType<KeyValueTableProps['classes']>,
            default: () => ({}),
        },
        styles: {
            type: Object as PropType<KeyValueTableProps['styles']>,
            default: () => ({}),
        },
    },
    emits: {
        'update:value': (_value: KeyValueRow[]) => true,
        change: (_item: KeyValueRow, _data: KeyValueRow[]) => true,
    },
    setup(props, {emit, slots, attrs, expose}) {
        const locale = useLocale('KeyValueTable')
        const config = useConfig()
        const formInstance = useFormInstance()
        const prefixCls = computed(() =>
            config.value.getPrefixCls('key-value-table', props.prefixCls ?? 'loncra-key-value-table'),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)

        const {
            rows,
            addRow,
            removeRow,
            startEditing,
            confirmRow,
            cancelRow,
            confirmAllEditingRows,
        } = useKeyValueTable(props, emit)

        const columns = computed<TableColumnType<KeyValueRowProp>[]>(() => [
            {
                ...KEY_VALUE_COLUMNS.key,
                key: 'key',
                dataIndex: props.keyProp?.field ?? 'key',
                title: props.keyProp?.title || locale.value.name,
            },
            {
                ...KEY_VALUE_COLUMNS.value,
                key: "value",
                dataIndex:  props.valueProp?.field ?? 'value',
                title: props.valueProp?.title ?? locale.value.value,
            },
            ...(props.editable
                ? [{...KEY_VALUE_COLUMNS.action, title: locale.value.action}]
                : []),
        ])

        expose({confirmAllEditingRows})

        async function confirmAndCloseRow(index: number, record: KeyValueRowProp) {
            if (formInstance) {
                const fields = columns.value
                    .filter(col => col.key !== 'action')
                    .map(col => [...props.formItemNamePrefix, index, col.dataIndex])
                try {
                    await formInstance.validateFields(fields)
                } catch {
                    return
                }
            }
            confirmRow(record)
        }

        function renderKeyCell(index: number, column: TableColumnType<KeyValueRowProp>, record: KeyValueRowProp) {

            if (!record.editing || record.keyProp?.readonly === true) {
                return record.key
            }

            const dataIndex = String(column.dataIndex)
            return (
                <FormItem
                    noStyle
                    hasFeedback
                    rules={record?.keyProp?.rules ?? props.keyProp?.config?.rules ?? [{required: true}]}
                    name={[...props.formItemNamePrefix, index, dataIndex]}
                    messageVariables={{label: String(column.title ?? '')}}
                >
                    <TooltipValidationFormItem>
                        <Input
                            classes={props.classes?.keyInput}
                            styles={props.styles?.keyInput}
                            value={readRowField(record, dataIndex)}
                            {...record?.keyProp?.props || {}}
                            onUpdate:value={(value: string) => writeRowField(record, dataIndex, value)}
                        />
                    </TooltipValidationFormItem>
                </FormItem>
            )
        }

        function renderValueCell(index: number, column: TableColumnType<KeyValueRow>, record: KeyValueRowProp) {

            const dataIndex = String(column.dataIndex)
            const current = readRowField(record, dataIndex)
            if (!record.editing || record.valueProp?.readonly === true) {
                return current
            }
            return (
                <FormItem
                    noStyle
                    hasFeedback
                    rules={record?.valueProp?.rules ?? props.valueProp?.config?.rules ?? [{required: true}]}
                    name={[...props.formItemNamePrefix, index, dataIndex]}
                    messageVariables={{label: String(column.title ?? '')}}
                >
                    <TooltipValidationFormItem>
                        {renderValueControl(record, current, {
                            multipleValue: props.multipleValue,
                            valueField: dataIndex,
                            classes: props.classes,
                            styles: props.styles,
                            prefixCls: prefixCls.value,
                        })}
                    </TooltipValidationFormItem>
                </FormItem>
            )
        }

        function renderActionCell(index: number, record: KeyValueRowProp) {
            if (record.hiddeAction) {
                return null
            }
            if (record.editing) {
                return (
                    <SpaceCompact class={props.classes?.action} style={props.styles?.action}>
                        <Button size="small" type="primary" onClick={() => void confirmAndCloseRow(index, record)}>
                            {h(CheckOutlined)}
                        </Button>
                        <Button size="small" type="primary" danger onClick={() => cancelRow(record, columns.value)}>
                            {h(CloseOutlined)}
                        </Button>
                    </SpaceCompact>
                )
            }
            return (
                <SpaceCompact class={props.classes?.action} style={props.styles?.action}>
                    <Button size="small" type="primary" onClick={() => startEditing(record)}>
                        {h(EditOutlined)}
                    </Button>
                    <Button size="small" type="primary" danger onClick={() => removeRow(record)}>
                        {h(DeleteOutlined)}
                    </Button>
                </SpaceCompact>
            )
        }

        return () => {
            const {class: attrClass, style: attrStyle, ...rest} = attrs
            return (
                <div
                    class={classNames(
                        prefixCls.value,
                        hashId.value,
                        cssVarCls.value,
                        props.rootClass,
                        props.classes?.root,
                        attrClass,
                    )}
                    style={props.styles?.root ? ([props.styles.root, attrStyle] as never) : (attrStyle as never)}
                >
                    <Table
                        {...rest}
                        classes={props.classes?.table}
                        styles={props.styles?.table}
                        pagination={false}
                        bordered
                        scroll={{y: TABLE_SCROLL_Y}}
                        dataSource={rows.value}
                        columns={columns.value}
                        rowKey="id"
                        v-slots={{
                            title:
                                props.title || slots.title
                                    ? () => (
                                        <Flex
                                            justify="space-between"
                                            align="center"
                                            class={props.classes?.title}
                                            style={props.styles?.title}
                                        >
                                            {slots.title ? slots.title({title: props.title}) : props.title}
                                            <Space>
                                                {props.addable ? (
                                                    <Button size="small" onClick={addRow}>{h(PlusOutlined)}</Button>
                                                ) : null}
                                                {slots.extras?.()}
                                            </Space>
                                        </Flex>
                                    )
                                    : undefined,
                            bodyCell: ({
                               index,
                               column,
                               record,
                            }: {
                                index: number
                                column: TableColumnType<KeyValueRow>
                                record: KeyValueRow
                            }) => {
                                if (column.key === "key") {
                                    return renderKeyCell(index, column, record)
                                }
                                if (column.key === "value") {
                                    return renderValueCell(index, column, record)
                                }
                                if (column.key === 'action') {
                                    return renderActionCell(index, record)
                                }
                                return null
                            },
                        }}
                    />
                </div>
            )
        }
    },
})

export default KeyValueTable
