import {computed, defineComponent, type PropType, ref, type SlotsType, toRef, watch} from 'vue'
import {Modal, Spin} from 'antdv-next'
import useApp from 'antdv-next/dist/app/useApp'
import {Form as LForm} from '@loncra/antdv-pro'
import {fillLocale} from '@loncra/antdv'
import {
  AgentHubService,
  AI_SERVER_PLUGIN_INSTALL_USER_SCOPE,
  AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE,
  type PluginInstallGroup,
  type UserPluginInstallResult,
  type UserPluginRequestBody,
} from '@loncra/client/ai'
import type {AgentConversationRecord} from '../../../conversation'
import {useLocale} from '../../../../_util/useLocale'
import {workspaceRecordsOf} from '../usePluginInstallForm'
import {usePluginInstallModal} from './usePluginInstallModal'
import InstallActionRows from './InstallActionRows'
import InstallModalFooter, {type InstallFooterAction} from './InstallModalFooter'
import InstallOwnershipTabs from './InstallOwnershipTabs'
import InstallScopeRows from './InstallScopeRows'
import InstallWorkspaceList from './InstallWorkspaceList'
import type {PluginAfterScopeSlotCtx, PluginCardRecord, PluginWorkspaceExtraSlotCtx, WorkspaceScopeOption} from '../../types'
import type {Self} from '../../../types'

const PluginInstallModal = defineComponent({
  name: 'LAgentHubPluginInstallModal',
  props: {
    open: {type: Boolean, required: true},
    record: {type: Object as PropType<PluginCardRecord>, default: undefined},
    form: {type: Object as PropType<UserPluginRequestBody>, default: {
      targetType: '',
      packageId: 0,
      scope: AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER,
      workspaceScope: AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL,
      workspaces: [],
      metadata: {},
    }},
    workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
    installs: {type: Array as PropType<UserPluginInstallResult[]>, default: () => []},
    self: {type: Object as PropType<Self>, default: undefined},
    ownershipSelectable: {type: Boolean, default: false},
    group: {type: Object as PropType<PluginInstallGroup>, default: undefined},
    ownershipLocked: {type: Number, default: undefined},
    toggleWorkspace: {type: Function as PropType<(id: string, checked: boolean) => void>, required: true},
  },
  emits: {
    'update:open': (_open: boolean) => true,
    installed: (_result: UserPluginInstallResult) => true,
    uninstalled: (_event: UserPluginRequestBody) => true,
    ownershipChange: (_ownership: number) => true,
  },
  slots: Object as SlotsType<{
    afterScope?: (ctx: PluginAfterScopeSlotCtx) => unknown
    workspaceItemExtra?: (ctx: PluginWorkspaceExtraSlotCtx) => unknown
  }>,
  setup(props, {emit, slots}) {
    const locale = useLocale('AgentHub')
    const {message} = useApp()
    const formRef = ref<{validate: () => Promise<unknown>}>()
    const spinning = ref(false)
    const form = props.form
    const showOwnershipRadio = computed(() =>
        props.group == null && props.ownershipSelectable && props.ownershipLocked == null,
    )
    const {
      scopedRow,
      scopedSelected,
      statusChecked,
      statusLoading,
      toggleStatus,
      uninstall,
    } = usePluginInstallModal({
      form,
      group: toRef(props, 'group'),
      installs: toRef(props, 'installs'),
      onInstalled: (result: UserPluginInstallResult) => emit('installed', result),
      onUninstalled: (event: UserPluginRequestBody) => emit('uninstalled', event),
    })
    const workspaceRecords = computed(() => workspaceRecordsOf(props.workspaces, form.scope ?? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER))
    watch(() => form.scope, () => {
      if (workspaceRecords.value.length === 0
        && form.workspaceScope !== AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL) {
        form.workspaceScope = AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.ALL
      }
    })

    const footerAction = computed<InstallFooterAction>(() =>
      props.group == null ? 'install' : 'save',
    )

    function onOwnershipChange(value: number): void {
      form.scope = value
      form.workspaces = []
    }

    function close(): void {
      emit('update:open', false)
    }

    async function onOk(): Promise<void> {
      await formRef.value?.validate()
      if (props.record?.id == null) {
        return Promise.reject(new Error('record.id is required'))
      }
      spinning.value = true
      try {
        const results = await AgentHubService.install(props.form)
        message.success(results.message)
        for (const item of results.data ?? []) {
          emit('installed', item)
        }
        close()
      } finally {
        spinning.value = false
      }
    }

    function renderFormBody(): unknown {
      return (
        <>
          <InstallScopeRows
            showOwnership={showOwnershipRadio.value}
            ownership={form.scope}
            workspaceScope={form.workspaceScope}
            hasWorkspaces={workspaceRecords.value.length > 0}
            onOwnershipChange={(ownership: number) => onOwnershipChange(ownership)}
            onWorkspaceScopeChange={(scope: WorkspaceScopeOption) => {
              form.workspaceScope = scope
            }}
          />
          <InstallActionRows
            group={props.group}
            workspaceScope={form.workspaceScope}
            scopedRow={scopedRow.value}
            scopedSelected={scopedSelected.value}
            statusChecked={statusChecked.value}
            statusLoading={statusLoading.value}
            onToggle={() => void toggleStatus()}
            onUninstall={() => void uninstall()}
          />
          {form.workspaceScope === AI_SERVER_PLUGIN_INSTALL_WORKSPACE_SCOPE.SPECIFIED
            ? (
              <InstallWorkspaceList
                records={workspaceRecords.value}
                form={form}
                record={props.record}
                group={props.group}
                toggleWorkspace={props.toggleWorkspace}
                v-slots={{
                  workspaceItemExtra: (ctx: PluginWorkspaceExtraSlotCtx) => slots.workspaceItemExtra?.(ctx),
                }}
              />
            )
            : null}
          {slots.afterScope?.({form, record: props.record, group: props.group, submit: () => onOk()})}
        </>
      )
    }

    return () => (
      <Modal
        open={props.open}
        title={fillLocale(locale.value.installTitle, {name: props.record?.name ?? ''})}
        footer={null}
        mask={{closable:false}}
        destroyOnHidden
        onCancel={close}
      >
        <Spin spinning={spinning.value}>
          <LForm ref={formRef} model={form} colon={false}>
            {props.group != null
              ? (
                <InstallOwnershipTabs
                  activeScope={form.scope ?? AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.USER}
                  record={props.record}
                  group={props.group}
                  self={props.self}
                  onChange={(ownership: number) => {
                    if (ownership !== form.scope) {
                      emit('ownershipChange', ownership)
                    }
                  }}
                  v-slots={{default: () => renderFormBody()}}
                />
              )
              : renderFormBody()}
            <InstallModalFooter
              action={footerAction.value}
              spinning={spinning.value}
              onOk={() => void onOk()}
              onClose={close}
            />
          </LForm>
        </Spin>
      </Modal>
    )
  },
})

export default PluginInstallModal
