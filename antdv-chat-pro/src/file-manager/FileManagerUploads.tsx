import {defineComponent, type PropType} from 'vue'
import {Upload} from 'antdv-next'
import {classNames} from '@loncra/antdv'
import type {FileManagerUploadsProps} from './types'

const FileManagerUploads = defineComponent({
    name: 'LFileManagerUploads',
    inheritAttrs: false,
    props: {
        prefixCls: {
            type: String,
            required: true,
        },
        hashId: String,
        cssVarCls: String,
        session: {
            type: Number,
            required: true,
        },
        onFileTrigger: {
            type: Function as PropType<FileManagerUploadsProps['onFileTrigger']>,
            required: true,
        },
        onDirTrigger: {
            type: Function as PropType<FileManagerUploadsProps['onDirTrigger']>,
            required: true,
        },
        onUploadChange: {
            type: Function as PropType<FileManagerUploadsProps['onUploadChange']>,
            required: true,
        },
    },
    setup(props) {
        return () => {
            const hidden = classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-hidden-upload`)
            return (
                <>
                    <Upload
                        key={`file-${props.session}`}
                        showUploadList={false}
                        beforeUpload={() => false}
                        multiple
                        class={hidden}
                        onChange={props.onUploadChange}
                    >
                        <span ref={(el) => props.onFileTrigger(el as HTMLElement | null)}/>
                    </Upload>
                    <Upload
                        key={`dir-${props.session}`}
                        showUploadList={false}
                        beforeUpload={() => false}
                        multiple
                        directory
                        class={hidden}
                        onChange={props.onUploadChange}
                    >
                        <span ref={(el) => props.onDirTrigger(el as HTMLElement | null)}/>
                    </Upload>
                </>
            )
        }
    },
})

export default FileManagerUploads
