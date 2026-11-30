import {computed, defineComponent, type PropType, type SlotsType, toRef} from 'vue'
import {Alert, Card, Empty, Flex, Pagination, Space, Tag, Typography} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {classNames, ICON_SELECT_AVATAR_MODE_VALUE, IconSelect} from '@loncra/antdv'
import {type TotalPage} from '@loncra/client/commons'
import {
  AI_SERVER_PLUGIN_INSTALL_USER_SCOPE,
  type UserPluginInstallResult,
  type UserPluginMetadata,
  type UserPluginRequestBody
} from '@loncra/client/ai'
import {useLocale} from '../../../_util/useLocale'
import {useFallbackTimeText} from '../../../_util/useTimeText'
import PluginInstallModal from './plugin-install-modal/PluginInstallModal'
import PluginCardAction from './PluginCardAction'
import {groupInstallsByPackageId, hasInstallForScope} from '../installGroupKinds'
import {AuthServerService} from '@loncra/client/auth'
import {usePluginInstallForm} from './usePluginInstallForm'
import useStyle, {AGENT_HUB_CARD_PREFIX} from './style'
import type {AgentConversationRecord} from '../../conversation'
import type {Self} from '../../types'
import type {PluginAfterScopeSlotCtx, PluginCardRecord, PluginCardSlots, PluginWorkspaceExtraSlotCtx} from '../types'

const PluginCard = defineComponent({
  name: 'LAgentHubPluginCard',
  props: {
    dataSource: {type: Object as PropType<TotalPage<PluginCardRecord>>, required: true},
    installs: {type: Array as PropType<UserPluginInstallResult[]>, default: () => []},
    targetType: {type: String, required: true},
    workspaces: {type: Array as PropType<AgentConversationRecord[]>, default: () => []},
    self: {type: Object as PropType<Self>, default: undefined},
    timeText: {type: Function as PropType<(unix?: number) => string>, default: undefined},
  },
  emits: {
    changePage: (_page: number, _pageSize: number) => true,
    installed: (_result: UserPluginInstallResult) => true,
    uninstalled: (_event: UserPluginMetadata) => true,
  },
  slots: Object as SlotsType<PluginCardSlots>,
  setup(props, {emit, slots}) {
    const locale = useLocale('AgentHub')
    const config = useConfig()
    const prefixCls = computed(() => config.value.getPrefixCls('agent-hub-card', AGENT_HUB_CARD_PREFIX))
    const [hashId, cssVarCls] = useStyle(prefixCls)
    const cls = (name: string) => `${prefixCls.value}-${name}`
    const {
      installOpen,
      installPackage,
      installGroup,
      ownershipLocked,
      installForm,
      onInstall,
      onInstallOwnership,
      onOwnershipChange,
      onManage,
      toggleWorkspace,
    } = usePluginInstallForm({
      targetType: props.targetType,

      installs: toRef(props, 'installs'),
      workspaces: toRef(props, 'workspaces')
    })
    const installGroups = computed(() => groupInstallsByPackageId(props.installs, props.targetType))
    const fallbackTimeText = useFallbackTimeText()

    function renderAction(record: PluginCardRecord) {
      return (
        <PluginCardAction
          record={record}
          installs={props.installs}
          workspaces={props.workspaces}
          self={props.self}
          targetType={props.targetType}
          onInstall={() => onInstall(record)}
          onInstallOwnership={(ownership: number) => onInstallOwnership(record, ownership)}
          onManage={() => onManage(record)}
        />
      )
    }

    function renderCard(record: PluginCardRecord) {
      const group = record.id == null ? undefined : installGroups.value.get(record.id)
      const showEnterpriseAlert = hasInstallForScope(group, AI_SERVER_PLUGIN_INSTALL_USER_SCOPE.ENTERPRISE) && !AuthServerService.isEnterpriseOwner(props.self)
      return (
        <Card
          key={record.id}
          size="small"
          classes={{body: cls('card-body')}}
          v-slots={{
            title: () => slots.title?.({record}),
            extra: () => renderAction(record),
          }}
        >
          <Flex gap="middle" vertical >
            <Flex gap="middle">
              <IconSelect
                preview
                value={record.icon || ICON_SELECT_AVATAR_MODE_VALUE.INPUT + record.name}
              />
              <Flex gap="small" vertical>
                <Flex justify="space-between" align="center">
                  <Space wrap>
                    {(record.tags || []).map((tag) => <Tag key={tag}>{tag}</Tag>)}
                  </Space>
                  {record.creationTime
                    ? (
                      <Typography.Text type="secondary" class={cls('time')}>
                        {(props.timeText ?? fallbackTimeText)(record.creationTime)}
                      </Typography.Text>
                    )
                    : null}
                </Flex>
                <div class={cls('summary')}>{record.summary}</div>
                {slots.after?.({record})}
              </Flex>
            </Flex>
            {showEnterpriseAlert
              ? (
                <Alert
                  type="warning"
                  showIcon
                  description={locale.value.enterpriseInstalledDescription}
                />
              )
              : null}
          </Flex>
        </Card>
      )
    }

    function renderCardList(elements: PluginCardRecord[]) {
      return (
        <Flex vertical class={cls('scroll')} gap="large">
          {elements.map((record) => renderCard(record))}
          <Pagination
            size="small"
            align="center"
            current={props.dataSource.number}
            hideOnSinglePage
            pageSize={props.dataSource.size}
            total={props.dataSource.totalCount}
            onChange={(page: number, pageSize: number) => emit('changePage', page, pageSize)}
          />
        </Flex>
      )
    }

    function renderEmpty() {
      return (
        <Flex class={cls('empty')} justify="center" align="center">
          <Empty />
        </Flex>
      )
    }

    return () => {
      const rootClass = classNames(prefixCls.value, hashId.value, cssVarCls.value)
      const elements = props.dataSource.elements || []
      return (
        <div class={rootClass}>
          {elements.length > 0 ? renderCardList(elements) : renderEmpty()}
          <PluginInstallModal
            open={installOpen.value}
            record={installPackage.value}
            workspaces={props.workspaces}
            installs={props.installs}
            self={props.self}
            form={installForm}
            group={installGroup.value}
            ownershipLocked={ownershipLocked.value}
            ownershipSelectable={AuthServerService.isEnterpriseOwner(props.self)}
            toggleWorkspace={toggleWorkspace}
            onOwnershipChange={onOwnershipChange}
            onUpdate:open={(open: boolean) => installOpen.value = open}
            onInstalled={(result: UserPluginInstallResult) => emit('installed', result)}
            onUninstalled={(event: UserPluginRequestBody) => {
              installOpen.value = false
              emit('uninstalled', event)
            }}
            v-slots={{
              afterScope: (ctx: PluginAfterScopeSlotCtx) => slots.afterModalScope?.(ctx),
              workspaceItemExtra: (ctx: PluginWorkspaceExtraSlotCtx) => slots.workspaceItemExtra?.(ctx),
            }}
          />
        </div>
      )
    }
  },
})

export default PluginCard
