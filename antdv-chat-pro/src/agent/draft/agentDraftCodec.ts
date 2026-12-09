import type {SlotConfigType} from '@antdv-next/x/dist/sender/interface'
import {type AgentDraftRecord, type DraftCodec, draftRecordId} from '@loncra/chat-core'
import {
    collectBlobsFromSlotConfig,
    persistableToSlotConfig,
    type RestoreDraftSlotFactories,
    slotConfigToPersistable,
} from '../../draft'

export type AgentDraftLive = SlotConfigType[]

export function createAgentDraftCodec(
    factories: RestoreDraftSlotFactories,
): DraftCodec<AgentDraftLive, AgentDraftRecord> {
    return {
        scope: 'agent',
        toRecord(live, ctx) {
            return {
                version: 1,
                scope: 'agent',
                id: draftRecordId(ctx.principal, ctx.targetId),
                principal: ctx.principal,
                targetId: ctx.targetId,
                updatedAt: Date.now(),
                slots: slotConfigToPersistable(live),
            }
        },
        collectBlobs(live) {
            return collectBlobsFromSlotConfig(live)
        },
        fromRecord(record, blobs) {
            return persistableToSlotConfig(record.slots, blobs, factories)
        },
    }
}
