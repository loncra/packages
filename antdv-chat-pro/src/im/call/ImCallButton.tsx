import {computed, defineComponent, type PropType, useAttrs} from 'vue'
import type {MenuInfo} from 'antdv-next'
import {Button, type ButtonProps, Dropdown, type MenuItemType} from 'antdv-next'
import {AudioOutlined, PhoneOutlined, VideoCameraOutlined} from '@antdv-next/icons'
import useApp from 'antdv-next/dist/app/useApp'
import {fillLocale} from '@loncra/antdv'
import {isEnumValue} from '@loncra/client/commons'
import {ChatCallService, type ChatCallType, MESSAGE_SERVER_CHAT_CALL_TYPE} from '@loncra/client/message'
import {useLocale} from '../../_util/useLocale.ts'
import {useImChatCall} from './useImChatCall.ts'

const ImCallButton = defineComponent({
    name: 'LImCallButton',
    inheritAttrs: false,
    props: {
        roomId: {type: Number, required: true},
        peerName: {type: String, required: true},
        principals: {type: Array as PropType<string[]>, required: true},
        type: String as PropType<ButtonProps['type']>,
    },
    setup(props) {
        const attrs = useAttrs()
        const locale = useLocale('ImCall')
        const session = useImChatCall()
        const {message} = useApp()
        const items = computed<MenuItemType[]>(() => [
            {
                key: MESSAGE_SERVER_CHAT_CALL_TYPE.VIDEO,
                label: locale.value.videoAction,
                icon: () => <VideoCameraOutlined/>,
            },
            {
                key: MESSAGE_SERVER_CHAT_CALL_TYPE.VOICE,
                label: locale.value.voiceAction,
                icon: () => <AudioOutlined/>,
            },
        ])

        async function start(type: ChatCallType) {
            if (!navigator.mediaDevices?.getUserMedia) {
                message.error(locale.value.unsupported)
                return
            }
            try {
                const calling = props.principals.filter((name) => name !== session.host.self.systemName)
                const created = await ChatCallService.create(props.roomId, type, calling)
                if (!created.data) {
                    return
                }
                const template = isEnumValue(type, MESSAGE_SERVER_CHAT_CALL_TYPE.VIDEO)
                    ? locale.value.videoTitle
                    : locale.value.voiceTitle
                await session.open(fillLocale(template, {user: props.peerName}), created.data)
            } catch (error) {
                console.error(error)
            }
        }

        return () => (
            <Dropdown
                menu={{items: items.value}}
                trigger={['click']}
                arrow
                placement="topRight"
                onMenuClick={(info: MenuInfo) => {
                    const type = Number(info.key)
                    if (isEnumValue(type, MESSAGE_SERVER_CHAT_CALL_TYPE.VIDEO)) {
                        void start(MESSAGE_SERVER_CHAT_CALL_TYPE.VIDEO)
                    } else if (isEnumValue(type, MESSAGE_SERVER_CHAT_CALL_TYPE.VOICE)) {
                        void start(MESSAGE_SERVER_CHAT_CALL_TYPE.VOICE)
                    }
                }}
            >
                <Button {...attrs} type={props.type} v-slots={{icon: () => <PhoneOutlined/>}}/>
            </Dropdown>
        )
    },
})

export default ImCallButton
