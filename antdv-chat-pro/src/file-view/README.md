# `FileView` 文件预览

左右分栏的只读文件预览：目录树和多页签。目录树默认在左侧。目录和文件内容由调用方的数据口提供，控件本身不访问附件服务。

## 何时使用 {#when-to-use}

- 需要同一套目录树、刷新、预览和定位，而文件来自不同存储时。
- 上传、重命名、删除、保存使用 `FileManager`。附件场景用 `AttachmentFileEditor`。

## 代码演示 {#examples}

```vue
<FileView :source="source" name="文档" />
```

```ts
const source: FileViewSource = {
  async list(parent) {
    return parent ? parent.children ?? [] : roots
  },
  async open(node) {
    return {type: 'url', url: node.id}
  },
}
```

## API

### 属性 {#props}

| 属性                  | 说明                                                          | 类型                                       | 默认值            | 版本 |
|-----------------------|---------------------------------------------------------------|--------------------------------------------|-------------------|------|
| source                | 列目录与打开文件。`open` 返回 `url` 或 `blob`                 | `FileViewSource`                           | 必填              | -    |
| name                  | 目录树标题                                                    | `string`                                   | -                 | -    |
| height / maxHeight    | 根容器高度                                                    | `string \| number`                         | -                 | -    |
| treePanel             | 目录树栏的位置、尺寸和是否收缩。缺哪一项就用该项默认值        | `FileViewTreePanel`                        | 见下              | -    |
| getIcon               | 目录树和页签共用的文件图标                                    | `(node: FileViewNode) => VNodeChild`       | 文件夹 / 文件图标 | -    |
| confirmClose          | 关闭页签前的确认。返回 `false` 则留下该页                     | `(node: FileViewNode) => Promise<boolean>` | -                 | -    |
| dirty                 | 页签图标是否显示圆点。渲染页签时调用                          | `(node: FileViewNode) => boolean`          | -                 | -    |
| onDownload            | 页签栏下载按钮的点击。不传时按钮仍在，点击无效果              | `(node: FileViewNode) => void`             | -                 | -    |
| toolbarActions        | 接在刷新后面的工具栏动作，和刷新一起放进同一个 `ActionButton` | `ResolvedAction[]`                         | -                 | -    |
| menuItems             | 行上「…」菜单的追加项。目录本身已有刷新                       | `(node: FileViewNode) => MenuItemType[]`   | -                 | -    |
| classes / styles      | 语义化区域                                                    | 见下                                       | -                 | -    |
| prefixCls / rootClass | 前缀 / 根类名                                                 | `string`                                   | -                 | -    |

没有 `readonly`。本控件自己的文本页始终只读；`pane` 返回内容时改由调用方渲染。页签栏始终有下载和定位。`source`
对象身份变化时会重新加载根目录。按类型分发的预览是 `FilePaneRenderer`。`treePanel` 不传，或只传其中几项时，缺的项分别是
`placement: 'left'`、`defaultSize: '20%'`、`min: '10%'`、`max: '30%'`、`collapsed: false`。尺寸都作用在目录树栏上，树在左或在右都一样。`collapsed` 为 `true` 时目录树栏收到宽度 0，分栏条和折叠按钮还在，可以再展开。展开后回到收缩前的宽度；还没展开过时由分栏按最小宽度打开。`collapsed` 变化时同步收缩或展开。目录树标题栏按当前宽度收缩：名称超出时省略，右侧 `ActionButton` 始终留在栏内。

文本一次读入全文，`blob.text()` 按 UTF-8 显示。本控件不按文件大小拒绝打开。分类：有 `mime` 时先看 `mime`；工作空间这类无 `mime` 节点按扩展名。图片、视频、音频走对应预览。已知文本扩展名和无扩展名文件走文本。其余为无法预览。无法预览的页不调用 `source.open`。打开失败时也会走 `fallback`。

### 插槽 {#slots}

| 插槽     | 说明                                                                         | 类型                       | 版本 |
|----------|------------------------------------------------------------------------------|----------------------------|------|
| title    | 替换行标题。返回空则显示 `name`                                              | `(props: {node}) => VNode` | -    |
| tabExtra | 下载按钮之前的内容。与下载、定位同在一个 `size="small"` 的 `SpaceCompact` 里 | `(props: {node}) => VNode` | -    |
| pane     | 替换当前页。返回空则按类型做只读预览                                         | `(props: {node}) => VNode` | -    |
| fallback | 无法预览或打开失败时的内容。返回空则显示默认不支持页                         | `(props: {node}) => VNode` | -    |

### 方法 {#methods}

| 方法      | 说明                                          | 类型                                               | 版本 |
|-----------|-----------------------------------------------|----------------------------------------------------|------|
| reveal    | 展开已加载的祖先并滚到该行                    | `(id: string) => void`                             | -    |
| reload    | `null` 重载根并清空页签；目录节点只重载其子项 | `(node: FileViewNode \| null) => Promise<void>`    | -    |
| closeTabs | 关掉匹配的页签                                | `(match: (node: FileViewNode) => boolean) => void` | -    |

## 类型 {#types}

### FileViewOpenResult {#fileviewopenresult}

| 属性 | 说明                      | 类型              | 默认值 | 版本 |
|------|---------------------------|-------------------|--------|------|
| type | `url` 或 `blob`           | `'url' \| 'blob'` | -      | -    |
| url  | `type` 为 `url` 时的地址  | `string`          | -      | -    |
| blob | `type` 为 `blob` 时的内容 | `Blob`            | -      | -    |

图片、视频、音频把地址当作 `src`。`blob` 会做成对象地址，页关闭或重新加载时由预览壳撤销。文本对地址发请求，或调用
`blob.text()` 按 UTF-8 显示。

### FileViewTreePanel {#fileviewtreepanel}

| 属性        | 说明           | 类型                 | 默认值 | 版本 |
|-------------|---------------|----------------------|--------|------|
| placement   | 目录树在分栏的哪一侧。`right` 时预览在左、树在右 | `'left' \| 'right'`  | `'left'` | -    |
| defaultSize | 目录树栏初始宽 | `string \| number`   | `'20%'` | -    |
| min         | 目录树栏最小宽 | `string \| number`   | `'10%'` | -    |
| max         | 目录树栏最大宽 | `string \| number`   | `'30%'` | -    |
| collapsed   | 目录树栏是否收缩。`true` 时宽度为 0，分栏条仍可展开 | `boolean` | `false` | -    |

## 语义化 DOM {#semantic-dom}

| 区域              | 说明                                                                                                                                         |
|-------------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| root              | 根 div。类名顺序：`prefixCls`、`hashId`、`cssVarCls`、`classes.root`、`rootClass`、宿主 `class`。`style` 为高度、`styles.root`、宿主 `style` |
| splitter          | 左右分栏                                                                                                                                     |
| panel / panelMain | 目录树 / 页签。`treePanel.placement` 为 `left` 时树在左，为 `right` 时树在右                                                                 |
