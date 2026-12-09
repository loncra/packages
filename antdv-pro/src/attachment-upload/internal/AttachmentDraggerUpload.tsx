import {computed, defineComponent, h, type PropType, type Ref} from 'vue'
import type {UploadChangeParam} from 'antdv-next'
import {Space, TypographyText, TypographyTitle, UploadDragger} from 'antdv-next'
import {useConfig} from 'antdv-next/dist/config-provider/context'
import {UploadOutlined} from '@antdv-next/icons'
import {classNames, useTwoWayModel} from '@loncra/antdv'
import type {ObjectWriteResult} from '@loncra/client/resource'
import type {UploadFile} from 'antdv-next/dist/upload/interface'
import {useLocale} from '../../_util/useLocale'
import {ATTACHMENT_PREVIEW_MODE} from '../constants'
import type {
    AttachmentDraggerUploadProps,
    AttachmentFileItem,
    AttachmentPreviewMode,
    AttachmentPreviewRenderers,
    AttachmentUploadResolvedClassNames,
    AttachmentUploadResolvedStyles,
} from '../types'
import useStyle from '../style'
import AttachmentPreview from '../preview/AttachmentPreview'
import {useAttachmentUploadFiles} from './useAttachmentUploadFiles'
import {pickItemSlots} from './attachmentItemSlots'

const AttachmentDraggerUpload = defineComponent({
    name: 'LAttachmentDraggerUpload',
    inheritAttrs: false,
    props: {
        fileList: {
            type: Array as PropType<AttachmentFileItem[]>,
            default: () => [],
        },
        mode: {
            type: String as PropType<AttachmentPreviewMode>,
            default: ATTACHMENT_PREVIEW_MODE.LIST,
        },
        preview: {
            type: Boolean,
            default: false,
        },
        disabled: {
            type: Boolean,
            default: false,
        },
        changeThumbUrl: {
            type: Boolean,
            default: true,
        },
        multiple: Boolean,
        accept: String,
        dedupe: Boolean,
        maxCount: Number,
        canPreview: Function as PropType<AttachmentDraggerUploadProps['canPreview']>,
        canDelete: Function as PropType<AttachmentDraggerUploadProps['canDelete']>,
        canDownload: Function as PropType<AttachmentDraggerUploadProps['canDownload']>,
        classes: Object as PropType<AttachmentUploadResolvedClassNames>,
        styles: Object as PropType<AttachmentUploadResolvedStyles>,
        previewRenderers: Object as PropType<AttachmentPreviewRenderers>,
        prefixCls: String,
    },
    emits: {
        'update:fileList': (_list: AttachmentFileItem[]) => true,
        change: (_info: UploadChangeParam) => true,
        remove: (_file: UploadFile<ObjectWriteResult>) => true,
    },
    setup(props, {emit, slots, attrs}) {
        const locale = useLocale('AttachmentUpload')
        const config = useConfig()
        const prefixCls = computed(() =>
            config.value.getPrefixCls(
                'attachment-upload',
                props.prefixCls ?? 'loncra-attachment-upload',
            ),
        )
        const [hashId, cssVarCls] = useStyle(prefixCls)

        const fileList = useTwoWayModel(props, 'fileList', emit) as unknown as Ref<AttachmentFileItem[]>
        const {uploadFiles, antdFileList, onAntdFileListChange, beforeUpload} = useAttachmentUploadFiles(
            fileList,
            {dedupe: () => !!props.dedupe},
        )

        function onChange(info: UploadChangeParam) {
            onAntdFileListChange(info)
            emit('change', info)
        }

        const uploadClasses = computed(() => ({
            trigger: props.classes?.trigger,
        }))
        const uploadStyles = computed(() => ({
            trigger: props.styles?.trigger,
        }))

        return () => {
            const {class: _attrClass, style: _attrStyle, ...rest} = attrs
            const hashed = (...names: (string | undefined)[]) =>
                classNames(hashId.value, cssVarCls.value, ...names)
            const showTrigger =
                !props.maxCount || uploadFiles.value.length < props.maxCount || props.preview

            return (
                <AttachmentPreview
                    fileList={uploadFiles.value}
                    onUpdate:fileList={(list) => {
                        uploadFiles.value = list
                    }}
                    changeThumbUrl={props.changeThumbUrl}
                    classes={props.classes}
                    styles={props.styles}
                    previewRenderers={props.previewRenderers}
                    preview={props.preview}
                    mode={props.mode}
                    canPreview={props.canPreview}
                    canDelete={props.canDelete}
                    canDownload={props.canDownload}
                    prefixCls={prefixCls.value}
                    onRemove={(file) => emit('remove', file)}
                    v-slots={{
                        listBefore: showTrigger
                            ? () =>
                                !props.preview && !props.disabled ? (
                                    <UploadDragger
                                        {...rest}
                                        {...({
                                            classes: uploadClasses.value,
                                            styles: uploadStyles.value,
                                            maxCount: props.maxCount,
                                            multiple: props.multiple,
                                            accept: props.accept,
                                            fileList: antdFileList.value,
                                            beforeUpload: beforeUpload,
                                            showUploadList: false,
                                            onChange,
                                        } as Record<string, unknown>)}
                                    >
                                        <Space orientation="vertical">
                                            <TypographyTitle
                                                level={2}
                                                class={hashed(`${prefixCls.value}-dragger-title`)}
                                            >
                                                {h(UploadOutlined)}
                                            </TypographyTitle>
                                            <TypographyTitle
                                                level={5}
                                                class={hashed(`${prefixCls.value}-dragger-title`)}
                                            >
                                                {locale.value.draggerTitle}
                                            </TypographyTitle>
                                            <TypographyText type="secondary">
                                                {locale.value.draggerSubTitle
                                                    .replace('{maxCount}', String(props.maxCount ?? ''))
                                                    .replace('{count}', String(uploadFiles.value.length))}
                                            </TypographyText>
                                        </Space>
                                    </UploadDragger>
                                ) : null
                            : undefined,
                        ...pickItemSlots(slots),
                    }}
                />
            )
        }
    },
})

export default AttachmentDraggerUpload
