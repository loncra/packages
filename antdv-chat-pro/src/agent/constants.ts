export const PLUGIN_TRIGGER = '/'

export const FILE_TRIGGER = '@'

export const AGENT_CHAT_PANE = {CHAT: 'chat', HUB: 'hub'} as const

export type AgentChatPane = (typeof AGENT_CHAT_PANE)[keyof typeof AGENT_CHAT_PANE]
