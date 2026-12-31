# `AgentChat` Agent 助手套件

与 AI Agent 进行流式会话的完整页面：卡片壳（header 展示当前会话名）+ 左侧会话树 + 中间气泡对话 + 选中工作空间或会话后可出现的右侧工作空间文件栏，内置 SSE
流式对接、插件市场（MCP / Skill）、`/` 指令芯片、工具调用人工确认（HITL）、草稿与 token 用量展示——流式传输经
`AgentStreamTransport` 契约适配（默认 x-sdk 实现，可替换为任意环境实现）。

## 何时使用 {#when-to-use}

- 需要一个开箱即用的 Agent 对话页：宿主只提供当前用户、已安装插件列表与 SSE 鉴权头，流式连接、HITL 续跑、中断全部由套件自治。
- 需要在对话中按 `/` 挑选 MCP 工具或 Skill 指令、安装/管理插件、查看 token 用量时。

## 代码演示 {#examples}

```tsx
const self = {
    ...principal.details.metadata,
    systemName: principal.name,
}

<AgentChat
    installs={pluginInstalls}
    self={self}
    buildHeaders={buildAuthHeaders}
    onInstalled={(result) => upsertPluginInstall(result)}
    onUninstalled={(id) => removePluginInstall(id)}
    v-slots={{agentAvatar: () => <Avatar>AI</Avatar>}}
/>
```

流式会话自治：SSE 连接的建立 / 断开 / 重连、HITL 确认后的续跑、发送中断都由套件内部完成——会话激活时自动对运行中的 run 建流（
`loadHistory=false` 增量续传）、HITL 确认成功后自动重连、停止按钮调 `AgentService.interrupt`。事件只保留插件安装结果上报。SSE
事件按 `assistantMessageId + sseEventId` 幂等去重，重连重放不会重复渲染。

## 行为 {#behavior}

- **布局**：`Splitter` 左侧会话树（默认 `17%`，可拖 `15%`–`20%`）+ 主区。未选中工作空间或会话时仍是这两栏。选中工作空间或会话、且当前 pane
  不是插件市场时，右侧再出现文件栏。文件栏默认收起；展开默认 `30%`，可拖 `30%`–`40%`。展开或收起记在当前页，换会话或换工作空间时沿用这份状态。收起时编辑器保持挂载，已打开页签和未保存编辑都保留。主区在
  `chat` / `hub` 两个 pane 间切换，插件市场入口把 pane 切到 `hub`。插件市场期间不显示文件栏；回到对话后按记下的展开或收起状态恢复，并重新列出当前工作空间根目录，已打开页签不保留。文件栏只列当前工作空间执行目录，一次一层；不列用户级
  `AGENTS.md`、`MEMORY` 与 skills 路由。同一工作空间换会话保留已打开页签。换工作空间且有未保存文件编辑时先确认；取消则保持当前会话、文件栏和树选中。右侧文件栏由套件内部件
  `WorkspaceFileEditor` 渲染，不从包根导出。文件栏里目录树在右侧。文件栏打开和下载都走 `/agent/workspace/download`，内容是 base64 原始字节。重命名请求 `PUT /agent/workspace`。
- **插件市场扩展（`plugins`）**：`hub` pane 由内部 `AgentHub` 渲染，宿主经 `plugins` 条目（`{id, label?, icon?, component}`
  ）扩展或覆盖插件市场；条目与内置三类（`skill` / `mcp` / `installed`，类型图标查表在 `hub/constants.ts`，`pluginTypeIcon`
  兜底函数在 `hub/hubKinds.ts`）按 `id` 浅合并：
    - 命中内置 id：覆盖对应字段（宿主只写要改的字段，如把某个市场的渲染组件换掉）。
- **市场卡片按钮四态（`PluginCard`，判定与卸载动作在 `hub/card/usePluginInstallActions.ts`，安装表单状态在
  `hub/card/usePluginInstallForm.ts`）**：① 未安装 → 「安装」弹选择范围弹窗（企业 OWNER 额外出现"企业工作空间"选项，提交
  `scope=ENTERPRISE + workspaceScope=ALL`）；② 用户级（scope=USER、全部工作空间）→ 「卸载」直接确认；③ 工作空间级 ×N →
  「管理」按钮（hover 弹范围管理面：已装工作空间逐行展示版本漂移——锁定版本 ≠ `latestVersion`
  的行可勾选；「卸载选中」按勾选卸载，勾选含待升级行时出现「升级选中」按行重装到最新版本；仍有未覆盖空间时附「添加工作空间」入口，复用安装弹窗且锁定"指定工作空间"、过滤已装空间）；④
  企业级（scope=ENTERPRISE）→ 企业 OWNER（判定同上）显示「卸载」；普通成员不显示操作按钮，卡片正文以 warning Alert
  说明"由企业管理员统一安装、无法在此卸载"（文案键 `enterpriseInstalled*`）。
    - 新 id：追加为新分段，排在 server 枚举项之后；`label` 缺省用 `id`，`icon` 缺省用兜底图标，`component` 必填、缺了整条丢弃。
    - `installed` 是保留 id（「我的插件」分段，`label` 缺省走文案 `myPlugin`），允许覆盖。
    - `component` 须接受市场 props 契约（`installs` / `workspaces` / `onInstalled` / `onUninstalled`）；各分段组件的 props
      由 `useAgentHub` 在 options 表项上按 `props(ctx)` 函数形态装配（渲染时求值），market 子件不感知插件类型枚举；
      `installed` 保留 id 的组件额外接收 `pluginTypes`（server `PLUGIN_TARGET_TYPE_ENUM` 原始枚举，驱动「我的插件」的 Tabs）。
- **会话树**：数据来自 `AgentService`；默认工作区只有「新建」，会话节点只有「重命名 / 删除」，其余节点全量菜单。选中与展开受控（
  `update:selectedKeys` / `update:openKeys` 走内部状态，宿主无感）。
- **宿主扩展（`conversationHost`）**：套件保持环境无关，桌面端（Tauri 等）的本地工作空间、以及任何宿主自有数据源，都经
  `AgentChat` 的 `conversationHost` prop 以 `AgentConversationHost` 可选钩子注入，未传时行为与纯云端完全一致：
    - `conversationsLoader`：替换会话树数据源（宿主自行合并云端与本地列表，本地项排前）。
    - `displayName`：接管条目名称——会话树数据载入时解析一次并写回 `name`，会话树、发送区工作空间 chip、插件安装弹窗的工作空间选项、header
      会话名统一读 `name`；实现须由条目自身字段（如 `type`）推导，不得依赖上次解析结果（每次载入都会重复执行）。
    - `iconTone`：接管文件夹图标的色阶——与 `displayName` 同时在载入时解析一次写回 `tone`（仅工作空间条目），会话树、发送区工作空间
      chip、插件安装弹窗的选项图标统一读 `tone`；返回 `undefined` 落回默认推导（云端默认 primary、云端自定义 success）。
    - `menuKeys`：接管条目右键菜单（返回 `undefined` 落回按 type 推导）。
    - `onRemove`：删除接管——返回 `true` 表示宿主已处理（如清本地存储），包内跳过服务端删除并重载；返回 `false` 走服务端删除。
    - `workspaceActions`：向树头「工作空间」旁的动作按钮追加动作项。按钮统一用 `@loncra/antdv-pro` 的 `ActionButton`
      ：单动作渲染为普通按钮（浏览器端只有默认的「新建工作空间」），多动作自动折叠为下拉（桌面端多出「添加本地文件夹」等宿主动作）；
      `api.refresh` 供宿主动作完成后刷新会话树。
    - `fileFallback`：渲染工作空间文件栏里无法预览的文件。参数是 `{node, workspace}`。返回空则显示默认不支持页。未传时行为与纯云端一致。
- **发送与停止（sender 内聚）**：`AgentSender` 内部完成转块（指令 slot 抽成 `prefix` / `slotKind: 'instruction'` 块）与
  `AgentService.chat` 请求，成功后自行清空草稿，再以 `sent` 事件把响应交给 `AgentChat` 编排展示（会话树落位 / 气泡写入 /
  滚动 / SSE 重连）；`canceled` 事件对应停止（interrupt 当前会话）。停止后继续收 SSE，直到流结束；切会话或卸载页面时再断开连接。当前发送目标由 `target`（`AgentChatTarget`：
  `workspace` 恒有 + `conversation` 可空）描述——工作空间直聊时 `conversation` 为空，`conversationId` 用工作空间 id
  ，后端在该空间下新建会话并随响应落树；停止与运行态（`conversation.loading` 或存在 Processing 态 AI 气泡）都从
  target 上的共享会话对象推导。
- **指令芯片**：候选来自 `installs` 的过滤结果（targetType 为 MCP 或 SKILL、已激活、有 package、USER 装配或匹配当前工作区的
  ORG 装）。触发前缀固定 `PLUGIN_TRIGGER = '/'`（`agent/constants.ts`），菜单项 key 为 `group:id`。
- **目录菜单**：`AgentSender` 内建——`/` 候选面板与「+」菜单都由 `toCatalogMenuItems`（`sender/agentMenus.tsx`）分组渲染，
  选中与插入的执行逻辑在 `useAgentSender`（key 拼接统一走 `catalogItemKey`）；**未激活（status ≠ SUCCESS）的目录项菜单置灰且点击无动作**
  ——激活入口依赖服务端 `updateInstallStatus`，该能力恢复前禁用项不可从发送区激活。`instructionListRender` 插槽仅在非 `/` 前缀时生效。
- **草稿**：`createAgentDraftBinding` 按 `{principal}:agent:{targetId}` 读写，`targetId` 是当前会话 id。Agent 草稿**只有
  slots、没有 `refMessages`**（`AgentDraftRecord` 类型上就没有引用消息字段），存储走 `@loncra/chat-core/dexie`。
- **历史分页**：`useAgentHistory` 经 `AGENT_HISTORY_KEY` 向气泡列表 provide `loadMore`
  ，向上/向下翻页由气泡列表自行触发，页面不转发滚动事件；翻页不补页边界气泡，锚点滚动恢复保持关闭；切会话不恢复翻页锚点。
- **工具调用确认（HITL）**：待确认的工具块以 ThoughtChain 呈现，支持单条与全部放行/拒绝；确认调 `AgentService.resume`
  ，失败时回滚本地确认态，成功后自动重连续跑流。
- **token 用量**：AI 气泡 footer 展示该条回答的 input / output / cached 与缓存命中率（有 `tokenUsage` 元数据才展示），计算逻辑在
  `tokenUsage.ts`（未进包根出口）。

## API

### 属性 {#props}

| 属性             | 说明                                                                                                                                                                                                        | 类型                             | 默认值       | 版本 |
|------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------|--------------|------|
| self             | 当前登录用户；草稿 principal 与界面上的"我"的身份都取自 `systemName`                                                                                                                                        | `Self`                           | -            | -    |
| buildHeaders     | SSE 连接的鉴权头工厂（如宿主的 `buildAuthHeaders`）                                                                                                                                                         | `() => Record<string, string>`   | `() => ({})` | -    |
| transport        | SSE 传输适配器覆盖（默认 x-sdk 实现；uniapp 等环境注入自己的实现）                                                                                                                                          | `AgentStreamTransport`           | x-sdk 实现   | -    |
| installs         | 当前用户已安装插件列表，驱动 `/` 指令候选与「已安装」视图                                                                                                                                                   | `UserPluginInstallResult[]`      | `[]`         | -    |
| conversationHost | 宿主扩展钩子（数据源 / 名称 / 图标 / 菜单 / 删除接管 / 树头追加动作 / 无法预览文件），见行为节；未传则纯云端                                                                                               | `Partial<AgentConversationHost>` | -            | -    |
| plugins          | 插件市场扩展条目（按 id 覆盖内置类型或追加新类型），语义见行为节                                                                                                                                            | `PluginOverride[]`               | `[]`         | -    |
| timeText         | 相对时间文案（会话树、插件卡片时间、Skill 版本发布时间共用）。可选；未传时按 `CrudConfigProvider.dateTimeFormat` 显示绝对时间（单位秒，兜底内部换算）。相对时间接线示例：`(unix) => $dayjs(unix).fromNow()` | `(unix?: number) => string`      | -            | -    |

组件不声明 `expose`，无对外方法。

### 事件 {#events}

| 事件        | 说明                                                                                                                                         | 类型                                        | 版本 |
|-------------|----------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------|------|
| installed   | 插件安装成功（市场与确认弹窗上报）                                                                                                           | `(result: UserPluginInstallResult) => void` | -    |
| uninstalled | 插件卸载成功（载荷含 `scope` / `workspaceScope` / `workspaces`——`workspaces` 有值时 store 按工作空间精确移除，缺省移除该插件的全部安装记录） | `(event: UserPluginMetadata) => void`       | -    |

### 插槽 {#slots}

| 插槽        | 说明                                               | 类型               | 版本 |
|-------------|----------------------------------------------------|--------------------|------|
| agentAvatar | AI 头像；同时用于会话区气泡头像与空态 Welcome 图标 | `() => VNodeChild` | -    |

## 类型 {#types}

### AgentSession {#agentsession}

会话对象，在会话实体之上附加加载态与历史分页数据：

| 参数       | 说明                               | 类型                        | 默认值 | 版本 |
|------------|------------------------------------|-----------------------------|--------|------|
| （继承）        | 会话实体字段，含会话聊天状态 `status`                         | `AgentConversationEntity`   | -      | -    |
| loading         | 会话加载中                                                   | `boolean`                   | -      | -    |
| isOnFirstPage   | 历史是否已到最新一页                                         | `boolean`                   | -      | -    |
| isOnLastPage    | 历史是否已到最旧一页                                         | `boolean`                   | -      | -    |
| dataSource      | 历史消息分页数据，流式增量由此写回；消息行是 `AgentChatBubble`，系统行没有执行状态 | `PageResult<HistoryBubble>` | -      | -    |

### AgentChatTarget {#agentchattarget}

发送目标二元组：会话必属工作空间，发送区按它推导草稿 key、模型/类型默认值、运行态与请求载荷。

| 参数        | 说明                                                                                     | 类型                      | 默认值 | 版本 |
|-------------|------------------------------------------------------------------------------------------|---------------------------|--------|------|
| workspace   | 所属工作空间（点击工作空间直聊时即自身）                                                 | `AgentSession`            | -      | -    |
| conversation| 当前会话；**空值 = 工作空间直聊、尚未产生会话**（首条消息发送后由后端响应落树并切换）     | `AgentSession \| undefined` | -      | -    |

### Self {#self}

`PlatformUser | (UserMetadata & {systemName: string})`

`systemName` 用作草稿 principal；头像与名称展示由 `self` 整体经 `getPrincipalNameByUserDetails` 推导。

### PluginOverride {#pluginoverride}

插件市场扩展条目：`{id: string} & Partial<Omit<PluginComponent, 'id'>>`

| 参数      | 说明                                                                               | 类型        | 默认值 | 版本 |
|-----------|------------------------------------------------------------------------------------|-------------|--------|------|
| id        | 插件类型 id：内置 `skill` / `mcp` / `installed`，或宿主自定义                      | `string`    | -      | -    |
| label     | 分段文案；缺省时内置项走 server 枚举文案、`installed` 走 `myPlugin`、新类型用 `id` | `string`    | -      | -    |
| icon      | 分段图标；缺省用兜底图标                                                           | `Component` | -      | -    |
| component | 该类型的市场渲染组件；追加新类型时必填，缺了整条丢弃                               | `Component` | -      | -    |

## 套件内部件

宿主通常只装配 `AgentChat`；以下部件已进包根出口，供自绘场景单独使用：

| 部件                                      | 说明                                                                                                                                                                                          |
|-------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `AgentBubbleList`                         | 气泡列表：thinking / answer / 工具卡分组渲染，`resume` 事件上抛；翻页走 `AGENT_HISTORY_KEY`                                                                                                   |
| `AgentAssistantContent`                   | AI 回复内容块：思考块 / 回答块 / 工具调用卡 / 错误提示的分组渲染                                                                                                                              |
| `AgentUserContent`                        | 用户消息内容：指令 slot 渲染为带 `/skill` / `/mcp` 图标的 Tag                                                                                                                                 |
| `AgentBubbleFooter`                       | 气泡 footer：AI 气泡展示复制回答与 token 用量 Popover；用户气泡展示 chat type 与模型 Tag                                                                                                      |
| `AgentConversationList`                   | 会话树列表：按会话类型渲染图标与右键菜单                                                                                                                                                      |
| `useAgentConversations` / `agentMenuKeys` | 会话树状态机与右键菜单装配                                                                                                                                                                    |
| `useAgentHistory`                         | 历史分页与锚点定位，内部 provide `AGENT_HISTORY_KEY`——单独使用 `AgentBubbleList` 时须搭配它提供翻页                                                                                           |
| `AgentSender`                             | 发送区：草稿绑定 + `/` 指令芯片 + 目录菜单 + 模型/类型切换 + 发送与停止（请求、草稿清理、运行态推导全内聚在 `useAgentSender`；props 只收 `self` / `target` / `installs`，事件 `sent` / `canceled` 上抛响应与停止） |
| `SkillReleaseChangeLog`                   | Skill 版本变更记录（受控组件：`dataSource` 透传版本列表、`change` 事件手动切 tab 上抛，可脱离套件单独使用）；`timeText` 可选（发布时间文案，未传按 `CrudConfigProvider.dateTimeFormat` 兜底） |

未进包根出口的内部实现：`WorkspaceFileEditor`（`workspace-file-editor/`：按 `workspaceId` / `sourceOfTruth` 创建工作空间版
`FileManagerSource`，内部渲染 `FileManager` 并传入 `treePanel={{placement: 'right', collapsed: true}}`，目录树默认收缩；`list` 一次只列当前一层，根路径为空字符串；`hasDirty` / `confirmDiscard` /
`reload` 转发内部 `FileManager`）、`AgentHub` 及其市场子件（`hub/market/`：`MarketTabs` / `McpMarket` / `SkillMarket` /
`InstalledPlugins` / `useAgentHubPluginMarket` / `useSkillReleases` / `mcp-manual-auth/` / `skill-release-change-log/`
（含内部包装 `SkillReleaseChangeLogPanel`）；`hub/card/`：`PluginCard` / `PluginCardAction` / `usePluginInstallForm` /
`plugin-install-modal/`（`InstallOwnershipTabs` / `InstallScopeRows` / `InstallActionRows` / `InstallWorkspaceList` /
`InstallModalFooter`）；`hub/installGroupKinds.ts` / `hub/hubKinds.ts` / `hub/constants.ts`）、`AgentThinkBlock` /
`AgentToolCallCard` / `AgentToolContentRenderer` 及 `tool-call/contents/`（`AgentTavilySearchToolContent` /
`AgentTavilyExtractToolContent` / `AgentMarkdownToolContent`）/ `toolCallKinds.ts` / `AgentAnswerBlock`、`useAgentChat*` 系列 composable、`stream/`（`useAgentStream` 流编排与运行中 run
判定 + `xAgentStreamTransport` x-sdk 适配）、`sender/`（`useAgentSender` 发送域内聚 + `useAgentSenderOptions` 模型/类型/工作
空间 chip + `senderKinds` / `catalogKinds` / `agentMenus`）、草稿 codec。

样式：各子域独立 `genStyleHooks`，前缀 `loncra-agent-chat`（含卡片壳 `-card-root` / `-card-header` / `-card-body`）/
`loncra-agent-bubble` / `loncra-agent-conversation` / `loncra-agent-sender` / `loncra-workspace-file-editor`；hub 子域独立前缀
`loncra-agent-hub`（主壳）/`loncra-agent-hub-market` / `loncra-agent-hub-card` / `loncra-agent-hub-install` /
`loncra-agent-hub-changelog` / `loncra-agent-hub-release-version`，均可经 ConfigProvider 的 `getPrefixCls` 覆盖。
