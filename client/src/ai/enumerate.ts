export const AI_SERVER_AGENT_CONTENT_TYPE = {
    THINK: 'think',
    TOOL: 'tool',
    ANSWER: 'answer',
    ERROR: 'error',
    AGENT_STATUS_CHANGE: 'agentStatusChange',
    TOKEN_USAGE: 'tokenUsage',
    STREAM_START: 'streamStart',
    STREAM_STOP: 'streamStop',
    STREAM_END: 'streamEnd',
    ASSISTANT: 'assistant',
    GENERATE_CONVERSATION_NAME: 'generateConversationName',
} as const

export const AI_SERVER_AGENT_CONVERSATION_TYPE = {
    DEFAULT_WORKSPACE: 10,
    CUSTOMIZE_WORKSPACE: 20,
    WORKSPACE_CONVERSATION: 30,
} as const

export const AI_SERVER_EXECUTION_CHANNEL = {
    CLOUD: 'cloud',
    CLIENT: 'client',
} as const

export const AI_SERVER_AGENT_CHAT_TYPE = {
    ASK: 10,
    PLAN: 20,
    AGENT: 30,
} as const

export const AI_SERVER_AGENT_CHAT_STATUS = {
    READY: 10,
    RUNNING: 20,
    REQUEST_STOP: 25,
    STOPPED: 30,
    COMPLETED: 35,
    FAILED: 40,
} as const

export const AI_SERVER_AGENT_BLOCK_STATUS = {
    READY: 'ready',
    PENDING: 'pending',
    RUNNING: 'running',
    DONE: 'done',
    FAILED: 'failed',
} as const

export const AI_SERVER_AGENT_TOOL_BLOCK_STATUS = {
    PENDING: 'pending',
    ASKING: 'asking',
    ALLOWED: 'allowed',
    SUBMITTED: 'submitted',
    FINISHED: 'finished',
} as const

export const AI_SERVER_AGENT_TOOL_RESULT_STATE = {
    SUCCESS: 'success',
    ERROR: 'error',
    INTERRUPTED: 'interrupted',
    DENIED: 'denied',
    RUNNING: 'running',
    SUSPENDED: 'suspended',
} as const

export const AI_SERVER_QUESTIONNAIRE_STATUS = {
    PENDING: 'pending',
    SUBMITTING: 'submitting',
    SUBMITTED: 'submitted',
    EXPIRED: 'expired',
    ERROR: 'error',
    CANCELLED: 'cancelled',
} as const

export const AI_SERVER_QUESTIONNAIRE_QUESTION_TYPE = {
    SINGLE: 'single',
    MULTIPLE: 'multiple',
} as const

export const AI_SERVER_MCP_CLIENT_TYPE = {
    SSE: 'sse',
    STDIO: 'stdio',
    STREAMABLE_HTTP: 'streamableHttp',
} as const

export const AI_SERVER_MCP_CLIENT_AUTH_FIELD = {
    HEADERS: 'headers',
    QUERY_PARAMS: 'queryParams',
    ENV: 'env',
    ARGS: 'args',
} as const

export const AI_SERVER_SKILL_SOURCE_TYPE = {
    MANUAL: 20,
    GIT: 10,
} as const

export const AI_SERVER_SKILL_UPDATE_POLICY = {
    MANUAL: 10,
    AUTOMATIC: 20,
} as const

export const AI_SERVER_MODEL_TYPE = {
    CHAT: 10,
    IMAGE: 20,
    VIDEO: 30,
    VOICE: 40,
    MUSIC: 50,
} as const

export const AI_SERVER_PACKAGE_TYPE = {
    SYSTEM: 10,
    HUB: 20,
} as const

export const AI_SERVER_PLUGIN_TYPE = {
    SKILL: 'skill',
    MCP: 'mcp',
} as const

export const AI_SERVER_PLUGIN_INSTALL_SCOPE = {
    ALL: 10,
    SPECIFIED: 20,
} as const

export const AI_SERVER_API_KEY_MODE = {
    MANUAL: 10,
    OAUTH: 20,
    NONE: 30,
} as const

export const CHAT_BUBBLE_TYPE = {
    AI: 'ai',
    SYSTEM: 'system',
    USER: 'user',
    DIVIDER: 'divider',
} as const
