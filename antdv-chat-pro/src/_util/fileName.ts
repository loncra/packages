export const FILE_OR_FOLDER_NAME_MAX_LENGTH = 255
export const RESERVED_FILE_OR_FOLDER_NAME = new Set(['.', '..'])
export const ILLEGAL_FILE_OR_FOLDER_NAME = /[\u0000-\u001f\u007f/\\<>"|?*]/

export interface FileNameLocale {
    nameEmpty: string
    nameReserved: string
    nameIllegal: string
    nameTooLong: string
}

export function validateFileOrFolderName(
    name: string | undefined,
    locale: FileNameLocale,
): string | undefined {
    const value = name?.trim() ?? ''
    if (!value) {
        return locale.nameEmpty
    }
    if (RESERVED_FILE_OR_FOLDER_NAME.has(value)) {
        return locale.nameReserved
    }
    if (value.length > FILE_OR_FOLDER_NAME_MAX_LENGTH) {
        return locale.nameTooLong
    }
    if (ILLEGAL_FILE_OR_FOLDER_NAME.test(value)) {
        return locale.nameIllegal
    }
    return undefined
}
