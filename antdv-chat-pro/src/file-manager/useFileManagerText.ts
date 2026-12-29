import {computed, onMounted, onUnmounted, ref, watch} from 'vue'
import useApp from 'antdv-next/dist/app/useApp'
import {useFilePane} from '../file-view/useFilePane'
import type {FileManagerNode, FileManagerSource, FileManagerTextEntry} from './types'

export function useFileManagerText(options: {
    node: () => FileManagerNode
    source: () => FileManagerSource
    register: (id: string, entry: FileManagerTextEntry | undefined) => void
}) {
    const {message} = useApp()
    const pane = useFilePane(options.node(), () => options.source().open(options.node()))
    const dirty = ref(false)
    const ready = ref(false)
    const saving = ref(false)
    const baseline = ref('')

    async function save() {
        if (!dirty.value) {
            return
        }
        saving.value = true
        try {
            await options.source().save(options.node(), pane.content.value)
            baseline.value = pane.content.value
            dirty.value = false
        } catch (error) {
            message.error(error instanceof Error ? error.message : String(error))
        } finally {
            saving.value = false
        }
    }

    function publish() {
        options.register(options.node().id, {dirty: dirty.value, save})
    }

    watch(dirty, publish)

    watch(() => pane.loading.value, (loading, previous) => {
        if (previous && !loading) {
            baseline.value = pane.content.value
            dirty.value = false
            ready.value = true
        }
    })

    onMounted(() => {
        publish()
    })

    onUnmounted(() => {
        options.register(options.node().id, undefined)
    })

    return {
        content: pane.content,
        dirty,
        loading: computed(() => pane.loading.value || saving.value),
        ready,
        failed: pane.paneReason,
        context: pane.context,
        setContent(value: string) {
            pane.content.value = value
            if (!pane.loading.value) {
                dirty.value = value !== baseline.value
            }
        },
    }
}
