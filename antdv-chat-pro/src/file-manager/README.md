# `FileManager` 文件管理

在 `FileView` 上补上传、重命名、删除、文本保存和下载。读写都由调用方的 `FileManagerSource` 提供，控件本身不访问附件服务。

## 何时使用 {#when-to-use}

- 需要同一套目录树和预览，并且要改文件时。
- 只读查看时传入 `readonly`。此时没有上传、重命名、删除和保存，文本页走 `FileView` 的只读预览。下载和定位仍在。
- 纯只读预览直接用 `FileView`。附件桶里的文件用 `AttachmentFileEditor`。

`readonly` 优先于写入口：为真时不渲染上传、重命名、删除、保存，也不替换文本页。读失败由内部 `FileView` 提示；写失败由本控件提示，界面保持操作前状态。名称不合法时不调用 `source.rename`。非只读且文件可按文本编辑时，文本页换成可编辑内容，读取走 `source.open`，保存走 `source.save`。脏标记比较当前文本和打开或保存成功时记下的内容；改回原文后不再视为未保存。关闭未保存文本页会确认。上传到目录后重载该目录；上传到根目录、删除成功后重载根目录。根目录重载会清空全部页签。删除目录时关闭该节点及已加载子节点的页签。

## 代码演示 {#examples}

```vue
<FileManager :source="source" name="文档" />
```

```ts
const files = new Map<string, string>([['readme.md', '# demo']])

const source: FileManagerSource = {
  async list(parent) {
    if (parent) {
      return []
    }
    return [{id: 'readme.md', name: 'readme.md', dir: false, mime: 'text/markdown'}]
  },
  async open(node) {
    return {type: 'blob', blob: new Blob([files.get(node.id) ?? ''])}
  },
  async save(node, content) {
    files.set(node.id, content)
  },
  async upload(_target, next) {
    for (const file of next) {
      files.set(file.name, await file.text())
    }
  },
  async rename(node, name) {
    const content = files.get(node.id) ?? ''
    files.delete(node.id)
    files.set(name, content)
  },
  async remove(node) {
    files.delete(node.id)
  },
  download(node) {
    const blob = new Blob([files.get(node.id) ?? ''])
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = node.name
    link.click()
    URL.revokeObjectURL(url)
  },
}
```

`upload` 的 `target` 为 `null` 时上传到根目录。目录上传的相对路径由实现从 `File.webkitRelativePath` 读取。

## API

### 属性 {#props}

| 属性       | 说明                                                                                                                                 | 类型                                 | 默认值 | 版本 |
|------------|--------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------|--------|------|
| source     | 列目录、打开文件，以及保存、上传、重命名、删除、下载。对象身份变化时，内部 `FileView` 会重新加载根目录                                 | `FileManagerSource`                  | 必填   | -    |
| readonly   | 只读。不渲染写操作，也不替换文本页                                                                                                   | `boolean`                            | `false` | -    |
| name       | 传给内部 `FileView` 的标题                                                                                                           | `string`                             | -      | -    |
| height     | 写在本控件根上。有值时内部 `FileView` 用 `100%` 铺满                                                                                 | `string \| number`                   | -      | -    |
| maxHeight  | 写在本控件根上。有值时内部 `FileView` 用 `100%` 铺满                                                                                 | `string \| number`                   | -      | -    |
| getIcon    | 原样传给 `FileView`，参数是 `FileViewNode`                                                                                           | `(node: FileViewNode) => VNodeChild` | -      | -    |
| classes    | 语义化 DOM 类名表，区域见 [语义化 DOM](#semantic-dom)                                                                                | `FileViewClasses`                    | -      | -    |
| styles     | 语义化 DOM 样式表，区域与 `classes` 相同                                                                                             | `FileViewStyles`                     | -      | -    |
| rootClass  | 并入本控件根的类名                                                                                                                   | `string`                             | -      | -    |
| prefixCls  | 改前缀。默认值由组件内的 computed 兜底成 `'loncra-file-manager'`，这个非空兜底会屏蔽 `ConfigProvider` 的 `prefixCls`                   | `string`                             | -      | -    |
| class / style | 未声明，走 attrs：二者在渲染时被取出、落到根元素                                                                                  | -                                    | -      | -    |

除 `class` / `style` 之外的 attrs 一律落在本控件根上，不会进内部 `FileView`。`height` / `maxHeight` 写在这个根上。本控件不转发 `FileView` 的 `reveal` / `reload` / `closeTabs`。

## 类型 {#types}

### FileManagerSource {#filemanagersource}

| 属性     | 说明                                                         | 类型                                                                  | 默认值 | 版本 |
|----------|--------------------------------------------------------------|-----------------------------------------------------------------------|--------|------|
| list     | 列出子节点。`parent` 为 `null` 时列根目录                    | `(parent: FileViewNode \| null) => Promise<FileViewNode[]>`           | 必填   | -    |
| open     | 打开文件，返回 `url` 或 `blob`                               | `(node: FileViewNode) => Promise<FileViewOpenResult>`                 | 必填   | -    |
| save     | 保存文本内容                                                 | `(node: FileViewNode, content: string) => Promise<void>`              | 必填   | -    |
| upload   | 上传文件。`target` 为 `null` 时传到根目录                    | `(target: FileViewNode \| null, files: File[]) => Promise<void>`      | 必填   | -    |
| rename   | 重命名。调用前本控件已做名称校验                             | `(node: FileViewNode, name: string) => Promise<void>`                 | 必填   | -    |
| remove   | 删除节点                                                     | `(node: FileViewNode) => Promise<void>`                               | 必填   | -    |
| download | 下载节点                                                     | `(node: FileViewNode) => Promise<void> \| void`                       | 必填   | -    |

`FileManagerSource` 继承 `FileViewSource`。节点继续用 `FileViewNode`。存储实现需要的路径等字段放在 `node.extra`。重命名时本控件会在节点上写 `editing` / `editName`。

名称不能为空，不能为 `.` 或 `..`，不能超过 255 个字符，不能包含 `/ \ < > " | ? *` 及控制字符。

### FileManagerNode {#filemanagernode}

| 属性     | 说明           | 类型                | 默认值 | 版本 |
|----------|----------------|---------------------|--------|------|
| editing  | 是否正在重命名 | `boolean`           | -      | -    |
| editName | 重命名输入值   | `string`            | -      | -    |
| children | 已加载的子节点 | `FileManagerNode[]` | -      | -    |

其余字段与 `FileViewNode` 相同。

## 语义化 DOM {#semantic-dom}

`classes` / `styles` 的类型分别是 `FileViewClasses` / `FileViewStyles`，两者共用下面这张区域表。

| 区域       | 说明                                                                                                                                         |
|------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| root       | 根 div。类名顺序：`prefixCls`、`hashId`、`cssVarCls`、`classes.root`、`rootClass`、宿主 `class`。`style` 为高度、`styles.root`、宿主 `style` |
| splitter   | 传给内部 `FileView` 的左右分栏                                                                                                               |
| panel      | 传给内部 `FileView` 的左树                                                                                                                   |
| panelMain  | 传给内部 `FileView` 的右页签                                                                                                                 |

无落点：内部 `FileView` 的根没有单独的 key。隐藏的上传触发器不是宿主入口。
