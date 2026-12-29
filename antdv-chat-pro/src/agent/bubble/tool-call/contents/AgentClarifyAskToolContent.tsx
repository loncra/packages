import {computed, defineComponent, inject, type PropType, ref} from 'vue'
import useApp from 'antdv-next/dist/app/useApp'
import type {
    QuestionnaireAnswers,
    QuestionnairePayload,
    QuestionnaireQuestion,
    QuestionnaireStatus,
    QuestionnaireSubmission
} from '@antdv-next/x-pro'
import {Questionnaire} from '@antdv-next/x-pro'
import type {AgentToolCallBlock} from '@loncra/chat-core'
import {getEnumValue, type NameValueEnumMetadata, type RestResult} from '@loncra/client/commons'
import {
    type AgentChatBasicResponseBody,
    AgentClarifyService,
    AI_SERVER_AGENT_TOOL_RESULT_STATE,
    AI_SERVER_QUESTIONNAIRE_QUESTION_TYPE,
    AI_SERVER_QUESTIONNAIRE_STATUS,
} from '@loncra/client/ai'
import {parseJsonObject} from '../constants.ts'
import {AGENT_RESUME_CONTEXT_KEY} from '../../useAgentAssistantContent.ts'
import {classNames} from "@loncra/antdv";

interface ClarifyReceipt {
    status?: QuestionnaireStatus
    payload?: QuestionnairePayload
    answers?: QuestionnaireAnswers
    submission?: QuestionnaireSubmission
}

function enumText(value: unknown): string | undefined {
    if (value == null) {
        return undefined
    }
    return getEnumValue(value as NameValueEnumMetadata<string> | string)
}

function resolveQuestionType(raw: unknown): QuestionnaireQuestion['type'] | undefined {
    const text = enumText(raw)
    if (!text) {
        return undefined
    }
    const value = text.toLowerCase()
    if (value === AI_SERVER_QUESTIONNAIRE_QUESTION_TYPE.SINGLE
        || value === AI_SERVER_QUESTIONNAIRE_QUESTION_TYPE.MULTIPLE) {
        return value
    }
    return undefined
}

function normalizeQuestion(raw: unknown): QuestionnaireQuestion | undefined {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return undefined
    }
    const question = raw as Record<string, unknown>
    const type = resolveQuestionType(question.type)
    if (typeof question.id !== 'string' || typeof question.title !== 'string') {
        return undefined
    }
    if (!type) {
        return undefined
    }
    return {
        ...question,
        type,
    } as QuestionnaireQuestion
}

function normalizePayload(source: Record<string, unknown> | undefined): QuestionnairePayload | undefined {
    if (!source || typeof source.id !== 'string' || !Array.isArray(source.questions)) {
        return undefined
    }
    const questions = source.questions.map(normalizeQuestion)
    if (questions.some((question) => question == null)) {
        return undefined
    }
    return {
        ...source,
        questions: questions as QuestionnaireQuestion[],
    } as QuestionnairePayload
}

function parsePayload(tool?: AgentToolCallBlock): QuestionnairePayload | undefined {
    const fromValue = parseJsonObject(tool?.value || '')
    const nested = fromValue?.payload
    const source = nested && typeof nested === 'object' && !Array.isArray(nested)
        ? nested as Record<string, unknown>
        : fromValue
    return normalizePayload(source)
}

function parseReceipt(output?: string): ClarifyReceipt | undefined {
    const object = parseJsonObject(output || '')
    if (!object) {
        return undefined
    }
    const payload = object.payload && typeof object.payload === 'object' && !Array.isArray(object.payload)
        ? normalizePayload(object.payload as Record<string, unknown>)
        : undefined
    const status = enumText(object.status) as QuestionnaireStatus | undefined
    return {
        ...object,
        status,
        payload,
    } as ClarifyReceipt
}

const AgentClarifyAskToolContent = defineComponent({
    name: 'LAgentClarifyAskToolContent',
    props: {
        toolCallBlock: {type: Object as PropType<AgentToolCallBlock>, required: true},
        assistantMessageId: {type: String, default: ''},
        disabled: {type: Boolean, default: false},
        prefixCls: {
            type: String,
            required: true,
        },
        hashId: String,
        cssVarCls: String,
    },
    emits: {
        resume: (_assistantMessageId: string) => true,
    },
    setup(props, {emit}) {
        const {message} = useApp()
        const resolveResumeContext = inject(AGENT_RESUME_CONTEXT_KEY, () => undefined)
        const localStatus = ref<QuestionnaireStatus>()
        const localAnswers = ref<QuestionnaireAnswers>()
        const errorText = ref<string>()

        const receipt = computed(() => parseReceipt(props.toolCallBlock.outputText))
        const payload = computed(() => receipt.value?.payload || parsePayload(props.toolCallBlock))
        const status = computed<QuestionnaireStatus>(() => {
            if (localStatus.value) {
                return localStatus.value
            }
            if (receipt.value?.status === AI_SERVER_QUESTIONNAIRE_STATUS.CANCELLED
                || props.toolCallBlock?.resultState === AI_SERVER_AGENT_TOOL_RESULT_STATE.INTERRUPTED) {
                return AI_SERVER_QUESTIONNAIRE_STATUS.CANCELLED
            }
            if (receipt.value?.status === AI_SERVER_QUESTIONNAIRE_STATUS.SUBMITTED || props.toolCallBlock.outputText) {
                return AI_SERVER_QUESTIONNAIRE_STATUS.SUBMITTED
            }
            return AI_SERVER_QUESTIONNAIRE_STATUS.PENDING
        })
        const answers = computed(() => localAnswers.value || receipt.value?.answers || {})

        async function submitQuestionnaire(skipped: boolean, submission?: QuestionnaireSubmission) {
            if (props.disabled) {
                return
            }
            const sourceOfTruth = resolveResumeContext()
            if (!sourceOfTruth || !props.assistantMessageId || !props.toolCallBlock?.id) {
                throw new Error('当前没有激活的会话，无法提交问卷')
            }
            localStatus.value = AI_SERVER_QUESTIONNAIRE_STATUS.SUBMITTING
            errorText.value = undefined
            if (submission?.answers) {
                localAnswers.value = submission.answers
            }
            const result: RestResult<AgentChatBasicResponseBody> = await AgentClarifyService.questionnaire({
                sourceOfTruth,
                assistantMessageId: props.assistantMessageId,
                toolCallId: props.toolCallBlock.id,
                skipped,
                submission,
            })
            if (!result.data) {
                throw new Error(result.message)
            }
            localStatus.value = skipped ? AI_SERVER_QUESTIONNAIRE_STATUS.CANCELLED : AI_SERVER_QUESTIONNAIRE_STATUS.SUBMITTED
            emit('resume', props.assistantMessageId)
        }

        return () => {
            if (!payload.value) {
                return null
            }
            return (
                <div class={classNames(props.hashId, props.cssVarCls, `${props.prefixCls}-questionnaire`)}>
                    <Questionnaire
                        payload={payload.value}
                        status={status.value}
                        disabled={props.disabled}
                        answers={answers.value}
                        error={errorText.value}
                        onUpdate:answers={(value: QuestionnaireAnswers) => localAnswers.value = value}
                        onSubmit={(submission: QuestionnaireSubmission) => {
                            void submitQuestionnaire(false, submission).catch((error) => {
                                localStatus.value = AI_SERVER_QUESTIONNAIRE_STATUS.ERROR
                                errorText.value = error instanceof Error ? error.message : String(error)
                                message.error(errorText.value)
                            })
                        }}
                        onSkip={() => {
                            void submitQuestionnaire(true).catch((error) => {
                                localStatus.value = AI_SERVER_QUESTIONNAIRE_STATUS.ERROR
                                errorText.value = error instanceof Error ? error.message : String(error)
                                message.error(errorText.value)
                            })
                        }}
                    />
                </div>
            )
        }
    },
})

export default AgentClarifyAskToolContent
