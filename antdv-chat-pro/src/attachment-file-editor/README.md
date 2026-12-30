# `AttachmentFileEditor` 附件文件编辑器

按 `bucket` / `path` 创建附件版 `FileManagerSource`，再渲染 `FileManager`。本控件只负责注入读写实现，并转发只读、标题和高度。

## 何时使用 {#when-to-use}

- 技能包等已经把文件放在附件桶里，需要管理这些文件。
- 只读查看时传入 `readonly`。此时没有上传、重命名、删除和保存，文本页走 `FileView` 的只读预览。下载和定位仍在。

`readonly` 由本控件转给 `FileManager`，写入口由 `FileManager` 过滤。列目录使用 `AttachmentService.findAttachment`，打开文件返回 `{type: 'url'}`。保存和上传走 `uploadFile`，重命名走 `moveAttachment`，删除走 `removeAttachment`，下载走 `AttachmentService.download`。附件路径等字段放在 `node.extra`。写操作失败由内部 `FileManager` 提示，附件 source 只抛出底层错误。`bucket` 或 `path` 变化时会换一份 source，内部随之重载根目录。

## 代码演示 {#examples}

```vue
<AttachmentFileEditor bucket="system.file" path="ai/skill/1/" name="demo" />
```

只读：

```vue
<AttachmentFileEditor readonly bucket="system.file" path="ai/skill/1/" name="demo" />
```

## API

### 属性 {#props}

| 属性          | 说明                                                                                                                         | 类型                                 | 默认值  | 版本 |
|---------------|------------------------------------------------------------------------------------------------------------------------------|--------------------------------------|---------|------|
| bucket        | 附件桶                                                                                                                       | `string`                             | 必填    | -    |
| path          | 根路径                                                                                                                       | `string`                             | 必填    | -    |
| readonly      | 只读。转给内部 `FileManager`                                                                                                 | `boolean`                            | `false` | -    |
| name          | 传给内部 `FileManager` 的标题                                                                                                | `string`                             | -       | -    |
| height        | 写在本控件根上。有值时内部 `FileManager` 用 `100%` 铺满                                                                      | `string \| number`                   | -       | -    |
| maxHeight     | 写在本控件根上。有值时内部 `FileManager` 用 `100%` 铺满                                                                      | `string \| number`                   | -       | -    |
| treePanel     | 原样传给内部 `FileManager` 的目录树栏位置、尺寸和是否收缩。不传时目录树在左侧且展开                                          | `FileViewTreePanel`                  | -       | -    |
| getIcon       | 原样传给内部 `FileManager`，参数是 `FileViewNode`                                                                            | `(node: FileViewNode) => VNodeChild` | -       | -    |
| classes       | 语义化 DOM 类名表，区域见 [语义化 DOM](#semantic-dom)                                                                        | `FileViewClasses`                    | -       | -    |
| styles        | 语义化 DOM 样式表，区域与 `classes` 相同                                                                                     | `FileViewStyles`                     | -       | -    |
| rootClass     | 并入本控件根的类名                                                                                                           | `string`                             | -       | -    |
| prefixCls     | 改前缀。默认值由组件内的 computed 兜底成 `'loncra-attachment-file-editor'`，这个非空兜底会屏蔽 `ConfigProvider` 的 `prefixCls` | `string`                             | -       | -    |
| class / style | 未声明，走 attrs：二者在渲染时被取出、落到根元素                                                                             | -                                    | -       | -    |

除 `class` / `style` 之外的 attrs 一律落在本控件根上，不会进内部 `FileManager`。`height` / `maxHeight` 写在这个根上。

## 语义化 DOM {#semantic-dom}

`classes` / `styles` 的类型分别是 `FileViewClasses` / `FileViewStyles`，两者共用下面这张区域表。

| 区域      | 说明                                                                                                                                         |
|-----------|----------------------------------------------------------------------------------------------------------------------------------------------|
| root      | 根 div。类名顺序：`prefixCls`、`hashId`、`cssVarCls`、`classes.root`、`rootClass`、宿主 `class`。`style` 为高度、`styles.root`、宿主 `style` |
| splitter  | 传给内部 `FileManager` 的分栏                                                                                                                |
| panel     | 传给内部 `FileManager` 的左树                                                                                                                |
| panelMain | 传给内部 `FileManager` 的右页签                                                                                                              |

无落点：内部 `FileManager` 的根没有单独的 key。
