export interface ImConversationLocale {
    search: string
    draft: string
    mention: string
    mentionLine: string
    detail: string
    pin: string
    unpin: string
    mute: string
    unmute: string
    delete: string
    deleteConfirmTitle: string
    deleteConfirmSingle: string
}

export interface AgentConversationLocale {
    pluginMarket: string
    workspaceTitle: string
    workspacePlaceholder: string
    createAgent: string
    createPersonalWorkspace: string
    createEnterpriseWorkspace: string
    rename: string
    delete: string
    deleteConfirmTitle: string
    deleteConfirmSingle: string
}

export interface ImBubbleLocale {
    reference: string
    undo: string
    undoConfirmTitle: string
    undoConfirmContent: string
    undoCountdown: string
    reedit: string
    selfUndo: string
    read: string
    unread: string
    readCount: string
    unreadCount: string
    name: string
    readTime: string
    creationTime: string
    me: string
}

export interface ImRoomLocale {
    add: string
    history: string
    setting: string
    name: string
    pinned: string
    muted: string
    open: string
    close: string
    memberManager: string
    addParticipant: string
    changeMember: string
    changeCoOwner: string
    removeMember: string
    removeMemberConfirmTitle: string
    removeMemberConfirmContent: string
    exit: string
    exitConfirmTitle: string
    exitConfirmContent: string
    deleteConversation: string
    deleteConfirmTitle: string
    deleteConfirmContent: string
    disband: string
    disbandConfirmTitle: string
    disbandConfirmContent: string
    renameSuccess: string
}

export interface ImHistoryLocale {
    title: string
    positioning: string
    message: string
    image: string
    video: string
    audio: string
    unknown: string
}

export interface ImChatLocale {
    everyone: string
    undoMessage: string
    selfUndo: string
    undoTime: string
    previewImage: string
    previewVideo: string
    previewAudio: string
    previewFile: string
    mentionNotification: string
    exitRoom: string
    roomRemove: string
    disbandRoom: string
    inputPlaceholder: string
    jumpToUnread: string
    unreadSystem: string
    noMore: string
}

export interface ImCallLocale {
    videoAction: string
    voiceAction: string
    videoTitle: string
    voiceTitle: string
    invitation: string
    closeCountdown: string
    reconnectTimeCountdown: string
    unsupported: string
    captureDenied: string
    unnamed: string
    ignore: string
    accept: string
    rejected: string
}

export interface AgentBubbleLocale {
    think: string
    toolCall: string
    allow: string
    allowAll: string
    reject: string
    rejectAll: string
    token: string
    tokenTotal: string
    tokenInput: string
    tokenOutput: string
    tokenCache: string
    tokenCacheHitRate: string
}

export interface AgentBubbleToolCallLocale {
    webSearch:string
    webExtract:string
    webMap:string
    activeTool:string
    executeTerminal:string
    listFiles:string
    readFile:string
    clarifyAsk:string
}


export interface AgentChatLocale {
    welcomeTitle: string
    welcomeDescription: string
    placeholder: string
    workspace: string
    noMore: string
}

export interface AgentHubLocale {
    myPlugin: string
    changelog: string
    install: string
    installed: string
    installTitle: string
    uninstall: string
    uninstallConfirmTitle: string
    workspaceScope: string
    workspaceScopeAll: string
    workspaceScopeSpecific: string
    workspace: string
    all: string
    auth: string
    ownership: string
    ownershipPersonal: string
    ownershipEnterprise: string
    enable: string
    disable: string
    activate: string
    activateConfirmTitle: string
    activateConfirmContent: string
    cancel: string
    manage: string
    save:string
    installForPersonal: string
    installForEnterprise: string
    status: string
    version: string
    uninstallPlugin: string
}

export interface FileViewLocale {
    untitled: string
    refresh: string
    locate: string
    download: string
    unsupported: string
    tooLarge: string
}

export interface AttachmentFileEditorLocale {
    uploadFile: string
    uploadDirectory: string
    rename: string
    delete: string
    deleteConfirmTitle: string
    deleteConfirmSingle: string
    save: string
    unsavedConfirm: string
    nameEmpty: string
    nameReserved: string
    nameIllegal: string
    nameTooLong: string
}

export interface FileEditorLocale {
    untitled: string
    refresh: string
    uploadFile: string
    uploadDirectory: string
    rename: string
    delete: string
    deleteConfirmTitle: string
    deleteConfirmSingle: string
    save: string
    locate: string
    download: string
    unsavedConfirm: string
    unsupported: string
    tooLarge: string
    nameEmpty: string
    nameReserved: string
    nameIllegal: string
    nameTooLong: string
}

export interface SystemUserPanelLocale {
    selectedMember: string
    phoneNumber: string
    email: string
}

export interface Locale {
    locale: string
    ImConversation?: ImConversationLocale
    AgentConversation?: AgentConversationLocale
    ImBubble?: ImBubbleLocale
    ImRoom?: ImRoomLocale
    ImHistory?: ImHistoryLocale
    ImChat?: ImChatLocale
    ImCall?: ImCallLocale
    AgentBubble?: AgentBubbleLocale
    AgentChat?: AgentChatLocale
    AgentBubbleToolCall?: AgentBubbleToolCallLocale
    AgentHub?: AgentHubLocale
    FileEditor?: FileEditorLocale
    FileView?: FileViewLocale
    AttachmentFileEditor?: AttachmentFileEditorLocale
    SystemUserPanel?: SystemUserPanelLocale
}
