import {computed, defineComponent, type PropType} from 'vue'
import {Divider, Space} from 'antdv-next'
import {KeyOutlined} from '@antdv-next/icons'
import {KeyValueTable, type KeyValueRow} from '@loncra/antdv'
import type {McpPackageEntity, UserPluginRequestBody} from '@loncra/client/ai'
import {useLocale} from '../../../../_util/useLocale'
import {seedManualAuthRows} from './kinds'

const McpManualAuthRows = defineComponent({
  name: 'LAgentHubMcpManualAuthRows',
  props: {
    form: {type: Object as PropType<UserPluginRequestBody>, required: true},
    record: {type: Object as PropType<McpPackageEntity>, required: true},
  },
  setup(props) {
    const locale = useLocale('AgentHub')
    const position = seedManualAuthRows(props.form, props.record)

    const rows = computed(() => position == null ? [] : props.form.metadata![position] as KeyValueRow[])

    function updateRows(updated: KeyValueRow[]): void {
      if (position != null) {
        props.form.metadata![position] = updated
      }
    }

    return () => {
      if (position == null) {
        return null
      }
      return (
        <>
          <Divider title-placement="start" plain>
            <Space>
              <KeyOutlined/>
              <span>{locale.value.auth}</span>
            </Space>
          </Divider>
          <KeyValueTable
            addable={false}
            formItemNamePrefix={['metadata', position]}
            columns={{key: {readonly: true, field: 'id'}}}
            value={rows.value}
            onUpdate:value={updateRows}
          />
        </>
      )
    }
  },
})

export default McpManualAuthRows
