export const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'])
export const VIDEO_EXT = new Set(['mp4', 'webm', 'ogg', 'mov', 'm4v'])
export const AUDIO_EXT = new Set(['mp3', 'wav', 'flac', 'm4a', 'aac'])

export const TEXT_APPLICATION_SUBTYPE = new Set([
    'json',
    'xml',
    'javascript',
    'ecmascript',
    'x-yaml',
    'yaml',
    'x-sh',
    'x-shellscript',
    'sql',
    'x-httpd-php',
    'xslt',
])

export const TEXT_EXT = new Set([
    'txt', 'md', 'markdown', 'json', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx',
    'vue', 'css', 'html', 'htm', 'xml', 'yml', 'yaml', 'py', 'java', 'kt',
    'rs', 'go', 'c', 'h', 'cpp', 'hpp', 'cs', 'sh', 'bash', 'zsh', 'sql',
    'toml', 'ini', 'cfg', 'conf', 'log', 'csv',
])

export const FILE_VIEW_TREE_PANEL = {
    placement: 'left',
    defaultSize: '30%',
    min: '0%',
    max: '50%',
    collapsed: false,
} as const
