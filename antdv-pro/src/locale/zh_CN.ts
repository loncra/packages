import type {Locale} from './index'

const locale: Locale = {
    locale: 'zh-CN',
    UserSelect: {
        all: '全部{name}',
    },
    AttachmentUpload: {
        draggerTitle: '点击或拖动文件至该区域进行上传',
        draggerSubTitle: '可上传 {maxCount} 个文件内容，当前已上传 {count}',
        deleteConfirmTitle: '删除确认',
        deleteConfirmSingle: '确定要删除该记录吗？',
        videoUnsupported: '您的浏览器不支持视频播放。',
    },
    Crud: {
        search: '搜索',
        reset: '重置',
        save: '保存',
        basicInformation: '基础信息',
        stale: {
            deletedTitle: '页面内容已失效',
            deletedContent: '找不到这条信息。若刚在别处删除过，请从列表重新进入。',
            modifiedTitle: '此记录已被其他人修改',
            modifiedContent: '服务器上的内容已经更新。你可以使用服务器版本（会丢弃你的修改），或保留自己的修改继续编辑。',
            useRemote: '使用服务器版本',
            keepMine: '保留我的修改',
        },
        clear: '清空',
        add: '新增',
        edit: '编辑',
        detail: '详情',
        action: '操作',
        deleteText: '删除',
        deleteSelected: '删除选中 {count} 项',
        deleteConfirmTitle: '删除确认',
        deleteConfirmSingle: '确定要删除该记录吗？',
        deleteConfirmBatch: '确定要删除选中的 {count} 条记录吗？',
        /**
         * 操作记录（审计）块的文案。
         * ⚠️ 与宿主旧文案**逐条一致**（`form.operationDataTrace` / `operation.*` / `authServer.auditEvent.*` / `common.remark`）
         * —— 那些旧 key **已删**，现在这里就是唯一来源 ✓（宿主声明层/工厂都写 `Crud.operationTrace.*` ✓）。
         */
        operationTrace: {
            title: '操作记录',
            auditType: '审计类型',
            target: '审计目标',
            time: '操作时间',
            principal: '操作账户',
            type: '操作类型',
            traceId: '关联业务 id',
            remark: '备注',
            data: '操作数据',
        },
    },
    ConfigProviderSetting: {
        lang: '语言',
        open: '开启',
        close: '关闭',
        defaultText: '默认',
        theme: {text: '主题', system: '跟随系统', dark: '暗黑模式', light: '白昼模式'},
        compact: '紧凑型',
        componentSize: '组件默认大小设置',
        wireframe: '边框化',
        tabs: {color: '颜色', size: '尺寸', style: '风格', other: '其他'},
        size: {
            common: '通用尺寸',
            large: '大',
            middle: '中',
            small: '小',
            lg: '大尺寸',
            md: '中大尺寸',
            sm: '中小尺寸',
            xl: '超大尺寸',
            xs: '小尺寸',
            xxl: '最大尺寸',
            xxs: '最小尺寸',
        },
        color: {
            text: '颜色',
            prepare: '预设颜色',
            colorPrimary: '品牌色',
            colorSuccess: '成功色',
            colorError: '错误色',
            colorWarning: '警告色',
            other: {
                blue: '蓝色',
                purple: '紫色',
                cyan: '青蓝色',
                red: '红色',
                orange: '橙色',
                yellow: '黄色',
                green: '绿色',
                magenta: '品红色',
                pink: '粉色',
                volcano: '火山色',
                geekblue: '极客蓝',
                lime: '酸橙色',
                gold: '金色',
            },
            active: {
                title: '激活态',
                subTitle: '在该色梯度下，用于深色或高对比场景中的选中、按下等强调。',
            },
            bg: {
                title: '浅背景',
                subTitle: '同色系浅色底，多用于层级较弱的背景或弱化选中。',
            },
            bgHover: {
                title: '浅背景（悬停）',
                subTitle: '与浅背景成对的悬停色，用于可交互区域的 Hover 反馈。',
            },
            border: {
                title: '描边',
                subTitle: '该梯度下的轮廓色，常用于 Slider、输入框等描边。',
            },
            borderHover: {
                title: '描边（悬停）',
                subTitle: '描边在悬停时变化，用于 Button、Slider 等边框 Hover。',
            },
            hover: {
                title: '悬停态',
                subTitle: '该梯度下用于一般控件面或图标的悬停强调（非专用文本色）。',
            },
            colorText: {
                title: '文本色',
                subTitle: '该梯度下正文、辅助文案及图标的主用色。',
            },
            colorTextActive: {
                title: '文本（激活）',
                subTitle: '文本或链接在激活、选中状态下的颜色。',
            },
            colorTextHover: {
                title: '文本（悬停）',
                subTitle: '文本或链接在鼠标悬停时的颜色。',
            },
        },
        border: {
            radius: '圆角',
            shadow: '阴影',
            shadowSecondary: '2 级元素阴影',
            shadowTertiary: '3 级元素阴影',
        },
        font: {text: '字号', heading: '{number} 级标题字号'},
        lineHeight: {text: '行高', heading: '{number} 级字号标签行高'},
        margin: '外间距',
        padding: '内间距',
        transparency: {text: '透明度', loading: '加载状态的透明度', image: '图片不透明度'},
    },
}

export default locale
