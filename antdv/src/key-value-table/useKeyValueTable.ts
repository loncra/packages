import {reactive, type Ref} from 'vue'
import {type ModelEmit, useTwoWayModel} from '../_util/useTwoWayModel'
import {readRowField, writeRowField,} from './keyValueTableKinds'
import type {KeyValueRowProp} from './types'
import type {TableColumnType} from "antdv-next";

interface KeyValueTableSource {
    value: KeyValueRowProp[]
    multipleValue?: boolean
}

export function useKeyValueTable(props: KeyValueTableSource, emit: ModelEmit) {
    const rows = useTwoWayModel(props, 'value', emit) as unknown as Ref<KeyValueRowProp[]>

    function createRow(id: string, value: string | string[] = ''): KeyValueRowProp {
        return {id, key: '', value, editing: true}
    }

    function addRow() {
        rows.value = [...rows.value, reactive(createRow(crypto.randomUUID(), props.multipleValue ? [] : ''))]
    }

    function removeRow(record: KeyValueRowProp) {
        rows.value = rows.value.filter((row) => record.id !== row.id)
        emit('change', record, rows.value)
    }

    function confirmRow(record: KeyValueRowProp) {
        record.editing = false
        delete record.origin
        emit('change', record, rows.value)
    }

    function cancelRow(record: KeyValueRowProp, columns:TableColumnType<KeyValueRowProp>[]) {
        record.editing = false
        if (!record.origin) {
            return
        }
        const keyCol = columns.find(col => col.key === 'key')
        if (keyCol) {
            const value = readRowField(record.origin, String(keyCol.dataIndex))
            writeRowField(record, String(keyCol.dataIndex), value)
        }

        const valueCol = columns.find(col => col.key === 'value')
        if (valueCol) {
            const value = readRowField(record.origin, String(valueCol.dataIndex))
            writeRowField(record, String(valueCol.dataIndex), value)
        }
        delete record.origin
        emit('change', record, rows.value)
    }

    function confirmAllEditingRows() {
        for (const row of rows.value) {
            if (row.editing) {
                confirmRow(row)
            }
        }
    }

    function startEditing(record: KeyValueRowProp) {
        record.editing = true
        record.origin = {...record}
    }

    return {
        rows,
        addRow,
        removeRow,
        startEditing,
        confirmRow,
        cancelRow,
        confirmAllEditingRows,
    }
}
