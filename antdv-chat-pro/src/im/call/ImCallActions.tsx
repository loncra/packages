import {defineComponent, type PropType, ref} from 'vue'
import {Button, Space} from 'antdv-next'
import {CheckOutlined, CloseOutlined, StopOutlined} from '@antdv-next/icons'
import useApp from 'antdv-next/dist/app/useApp'
import {useLocale} from '../../_util/useLocale.ts'
import {callNotificationKey} from './constants.ts'
import {type ImChatCallSession, useImChatCall} from './useImChatCall.ts'

const ImCallActions = defineComponent({
    name: 'LImCallActions',
    props: {
        callId: {type: Number, required: true},
        session: {type: Object as PropType<ImChatCallSession>},
    },
    setup(props) {
        const session = props.session ?? useImChatCall()
        const locale = useLocale('ImCall')
        const {notification} = useApp()
        const loading = ref(false)

        function dismiss() {
            notification.destroy(callNotificationKey(props.callId))
        }

        return () => (
            <Space>
                <Button
                    type="link"
                    size="small"
                    onClick={dismiss}
                    v-slots={{icon: () => <StopOutlined/>}}
                >
                    {locale.value.ignore}
                </Button>
                <Button
                    variant="solid"
                    color="green"
                    size="small"
                    loading={loading.value}
                    onClick={async () => {
                        loading.value = true
                        try {
                            await session.accept(props.callId)
                        } finally {
                            loading.value = false
                        }
                    }}
                    v-slots={{icon: () => <CheckOutlined/>}}
                >
                    {locale.value.accept}
                </Button>
                <Button
                    danger
                    type="primary"
                    size="small"
                    loading={loading.value}
                    onClick={async () => {
                        loading.value = true
                        try {
                            await session.reject(props.callId)
                        } finally {
                            loading.value = false
                        }
                    }}
                    v-slots={{icon: () => <CloseOutlined/>}}
                >
                    {locale.value.rejected}
                </Button>
            </Space>
        )
    },
})

export default ImCallActions
