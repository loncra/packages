import type {FileViewClasses, FileViewStyles} from '../types'

export function innerViewClasses(classes: FileViewClasses | undefined): FileViewClasses | undefined {
    if (!classes) {
        return undefined
    }
    return {splitter: classes.splitter, panel: classes.panel, panelMain: classes.panelMain}
}

export function innerViewStyles(styles: FileViewStyles | undefined): FileViewStyles | undefined {
    if (!styles) {
        return undefined
    }
    return {splitter: styles.splitter, panel: styles.panel, panelMain: styles.panelMain}
}
