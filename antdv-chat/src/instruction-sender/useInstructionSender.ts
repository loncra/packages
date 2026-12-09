import {nextTick, onUnmounted, ref} from 'vue'
import type {SlotConfigType} from '@antdv-next/x/dist/sender/interface'
import type {InstructionItem, InstructionMeasure, InstructionPopoverState, UseInstructionSenderParams,} from './types'
import {createInstructionViewportWatchers} from './instructionViewportWatchers'

const ZERO_WIDTH_SPACE = '\u200B'

export function useInstructionSender(params: UseInstructionSenderParams) {
    let editorScrollTarget: HTMLElement | null = null

    const instructionOption = ref<InstructionPopoverState>({
        open: false,
        measure: {
            location: -1,
            prefix: '',
            keyword: '',
            dataSource: [],
        },
        displayDataSource: [],
        activeIndex: 0,
        anchorStyle: {top: '0px', left: '0px'},
    })

    const instructionPopoverRef = ref<{ forceAlign?: () => void }>()
    const isComposing = ref(false)

    function getEditableRoot(): HTMLElement | null {
        if (!params.senderRef.value) {
            return null
        }
        const root = params.senderRef.value.nativeElement
        if (root.isContentEditable) {
            return root
        }
        return root.querySelector<HTMLElement>('[contenteditable="true"]')
    }

    function getCaretClientRect(): DOMRect | null {
        const sel = window.getSelection()
        if (!sel?.rangeCount || !sel.isCollapsed) {
            return null
        }
        const range = sel.getRangeAt(0).cloneRange()
        let rect = range.getBoundingClientRect()
        if (rect.width === 0 && rect.height === 0) {
            const marker = document.createElement('span')
            marker.textContent = ZERO_WIDTH_SPACE
            marker.style.display = 'inline-block'
            range.insertNode(marker)
            rect = marker.getBoundingClientRect()
            marker.remove()
            sel.removeAllRanges()
            sel.addRange(range)
        }
        return rect
    }

    function closeInstruction() {
        instructionOption.value.activeIndex = 0
        instructionOption.value.measure.keyword = ''
        instructionOption.value.measure.prefix = ''
        instructionOption.value.measure.location = -1
        instructionOption.value.measure.dataSource = []
        instructionOption.value.displayDataSource = []
        instructionOption.value.open = false
        watchers.unbindInstructionViewportWatchers()
    }

    function updateInstructionAnchor() {
        if (!instructionOption.value.open) {
            return
        }
        const rect = getCaretClientRect()
        if (!rect) {
            closeInstruction()
            return
        }
        instructionOption.value.anchorStyle = {
            top: `${rect.top}px`,
            left: `${rect.left}px`,
        }
        nextTick(() => requestAnimationFrame(() => instructionPopoverRef.value?.forceAlign?.()))
    }

    const watchers = createInstructionViewportWatchers({
        senderRef: params.senderRef,
        contextVisibleMargin: params.contextVisibleMargin,
        getEditableRoot,
        getCaretClientRect,
        isOpen: () => instructionOption.value.open,
        close: closeInstruction,
        refresh: updateInstructionAnchor,
    })

    function onEditorScroll() {
        if (!instructionOption.value.open) {
            return
        }
        updateInstructionAnchor()
    }

    function bindEditorScrollListener() {
        const sender = params.senderRef.value
        const editor = sender ? getEditableRoot() : null
        if (editor === editorScrollTarget) {
            return
        }
        editorScrollTarget?.removeEventListener('scroll', onEditorScroll)
        editorScrollTarget = editor
        editor?.addEventListener('scroll', onEditorScroll, {passive: true})
    }

    function getTextBeforeCursor(editor: HTMLElement): string {
        const sel = window.getSelection()
        if (!sel?.rangeCount || !sel.isCollapsed) {
            return ''
        }
        const range = sel.getRangeAt(0)
        if (!editor.contains(range.startContainer)) {
            return ''
        }
        const pre = document.createRange()
        pre.selectNodeContents(editor)
        pre.setEnd(range.startContainer, range.startOffset)
        return pre.toString().replace(new RegExp(ZERO_WIDTH_SPACE, 'g'), '')
    }

    function getLastMeasureIndex(
        text: string,
        prefix: string,
    ): { location: number; prefix: string; dataSource: InstructionItem[] } {
        const lastIndex = text.lastIndexOf(prefix)
        if (lastIndex < 0) {
            return {location: -1, prefix: '', dataSource: []}
        }
        return {
            location: lastIndex,
            prefix,
            dataSource: params.instructionMap.value[prefix] || [],
        }
    }

    function isValidInstructionTrigger(textBefore: string, location: number): boolean {
        if (location < 0) {
            return false
        }
        if (location === 0) {
            return true
        }
        return new RegExp(`[\\s${ZERO_WIDTH_SPACE}]`, 'g').test(textBefore[location - 1] ?? '')
    }

    function validateInstructionSearch(keyword: string, split = ' '): boolean {
        return !split || keyword.indexOf(split) === -1
    }

    function parseInstructionMeasure(textBefore: string, split = ' '): InstructionMeasure | null {
        for (const key in params.instructionMap.value) {
            const {location, prefix, dataSource} = getLastMeasureIndex(textBefore, key)
            if (!isValidInstructionTrigger(textBefore, location)) {
                continue
            }
            const keyword = textBefore.slice(location + prefix.length)
            if (!validateInstructionSearch(keyword, split)) {
                continue
            }
            return {
                location,
                prefix,
                keyword,
                dataSource,
            }
        }
        return null
    }

    function syncInstruction() {
        if (isComposing.value || params.disabled.value) {
            closeInstruction()
            return
        }
        const sender = params.senderRef.value
        if (!sender) {
            closeInstruction()
            return
        }
        const editor = getEditableRoot()
        if (!editor) {
            closeInstruction()
            return
        }

        bindEditorScrollListener()
        watchers.bindInstructionViewportWatchers()
        const measure = parseInstructionMeasure(getTextBeforeCursor(editor))
        if (!measure) {
            closeInstruction()
            return
        }

        const isNewSession =
            !instructionOption.value.open || instructionOption.value.measure.location !== measure.location

        instructionOption.value.measure = measure
        instructionOption.value.activeIndex = isNewSession ? 0 : instructionOption.value.activeIndex
        updateInstructionAnchor()
        instructionOption.value.displayDataSource = params.onFilterDataSource(
            instructionOption.value.measure.keyword,
            [...instructionOption.value.measure.dataSource],
            instructionOption.value.measure.prefix,
        )

        instructionOption.value.open = instructionOption.value.displayDataSource.length > 0
    }

    function onCompositionStart() {
        isComposing.value = true
    }

    function onCompositionEnd() {
        isComposing.value = false
        nextTick(syncInstruction)
    }

    function bindCompositionEvents() {
        const editor = getEditableRoot()
        if (!editor || editor.dataset.InstructionCompositionBound === '1') {
            return
        }
        editor.dataset.InstructionCompositionBound = '1'
        editor.addEventListener('compositionstart', onCompositionStart)
        editor.addEventListener('compositionend', onCompositionEnd)
    }

    // 粘贴 / Shift+Enter 后内容变长，输入区出现滚动；把光标滚回可视范围。
    // 只在光标出界时做最小滚动，编辑前文（光标本就可见）不会被拽动。
    function scrollCaretIntoView() {
        const editor = getEditableRoot()
        if (!editor) {
            return
        }
        const rect = getCaretClientRect()
        if (!rect) {
            return
        }
        const box = editor.getBoundingClientRect()
        if (rect.top < box.top) {
            editor.scrollTop += rect.top - box.top - 8
        } else if (rect.bottom > box.bottom) {
            editor.scrollTop += rect.bottom - box.bottom + 8
        }
    }

    // 纯文本粘贴拦截（捕获阶段，先于底座）：按 \n 拆行，用 insertText + insertLineBreak
    // 逐行插入——行间生成 <br>，PM 解析为 hardBreak；避免底座把 \r\n 整段塞进文本节点后
    // 在 DOM 同步 round-trip 中被空白规则折叠成空格。文件 / 富文本（HTML）粘贴走底座默认。
    function onPasteIntercept(event: ClipboardEvent) {
        const clipboard = event.clipboardData
        if (!clipboard || clipboard.files.length > 0 || clipboard.getData('text/html')) {
            return
        }
        const text = clipboard.getData('text/plain')
        if (!text) {
            return
        }
        event.preventDefault()
        event.stopPropagation()
        const lines = text.replace(/\r/g, '').split('\n')
        lines.forEach((line, index) => {
            if (line) {
                document.execCommand('insertText', false, line)
            }
            if (index < lines.length - 1) {
                document.execCommand('insertLineBreak')
            }
        })
    }

    let pasteInterceptRoot: HTMLElement | null = null

    function bindPasteIntercept() {
        const editor = getEditableRoot()
        if (!editor || pasteInterceptRoot === editor) {
            return
        }
        pasteInterceptRoot?.removeEventListener('paste', onPasteIntercept, {capture: true})
        pasteInterceptRoot = editor
        editor.addEventListener('paste', onPasteIntercept, {capture: true})
    }

    async function handleSenderChange(_value: string, _event?: Event, _slotConfigType?: SlotConfigType[]) {
        bindCompositionEvents()
        bindPasteIntercept()
        await nextTick(() => {
            syncInstruction()
            scrollCaretIntoView()
        })
    }

    function handleInstructionPick(option: InstructionItem) {
        const sender = params.senderRef.value
        const editor = getEditableRoot()
        if (!sender || !editor) {
            return
        }
        const measure = {...instructionOption.value.measure}
        const block = params.createInstructionSlot(option, measure)
        params.senderInsertInstruction(sender, block, measure)
        closeInstruction()
    }

    function selectChipBeforeCaret(editor: HTMLElement): void {
        const sel = window.getSelection()
        if (!sel?.rangeCount || !sel.isCollapsed) {
            return
        }
        const range = sel.getRangeAt(0)
        if (!editor.contains(range.startContainer)) {
            return
        }
        let node: Node | null = range.startContainer
        let offset = range.startOffset
        if (node.nodeType === Node.TEXT_NODE) {
            const before = (node.textContent ?? '').slice(0, offset)
            if (before !== '' && before !== ' ' && before !== '\u00A0') {
                return
            }
            node = node.previousSibling
        } else if (node instanceof HTMLElement) {
            node = node.childNodes[offset - 1] ?? null
            if (node?.nodeType === Node.TEXT_NODE) {
                const text = node.textContent ?? ''
                if (text !== '' && text !== ' ' && text !== '\u00A0') {
                    return
                }
                node = node.previousSibling
            }
        } else {
            return
        }
        if (!(node instanceof HTMLElement) || node.dataset.nodeType !== 'slot' || node.isContentEditable) {
            return
        }
        const next = document.createRange()
        next.setStartBefore(node)
        next.setEnd(range.startContainer, range.startOffset)
        sel.removeAllRanges()
        sel.addRange(next)
    }

    function handleSenderKeyDown(e: KeyboardEvent) {
        if (!instructionOption.value.open) {
            if (e.key === 'Backspace' && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const editor = getEditableRoot()
                if (editor) {
                    selectChipBeforeCaret(editor)
                }
            }
            return
        }
        const options = instructionOption.value.displayDataSource
        if (e.key === 'Escape') {
            e.preventDefault()
            closeInstruction()
            return false
        }
        if (options.length === 0) {
            return
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            instructionOption.value.activeIndex = (instructionOption.value.activeIndex + 1) % options.length
            return false
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault()
            instructionOption.value.activeIndex =
                (instructionOption.value.activeIndex - 1 + options.length) % options.length
            return false
        }
        if (e.key === 'Enter') {
            e.preventDefault()
            const picked = options[instructionOption.value.activeIndex]
            if (picked) {
                handleInstructionPick(picked)
            }
            return false
        }
    }

    onUnmounted(() => {
        watchers.unbindInstructionViewportWatchers()
        editorScrollTarget?.removeEventListener('scroll', onEditorScroll)
        editorScrollTarget = null
        pasteInterceptRoot?.removeEventListener('paste', onPasteIntercept, {capture: true})
        pasteInterceptRoot = null
        const editor = getEditableRoot()
        if (editor) {
            editor.removeEventListener('compositionstart', onCompositionStart)
            editor.removeEventListener('compositionend', onCompositionEnd)
        }
    })

    return {
        instructionPopoverRef,
        instructionOption,
        handleInstructionPick,
        handleSenderKeyDown,
        handleSenderChange,
    }
}

export type InstructionSenderApi = ReturnType<typeof useInstructionSender>
