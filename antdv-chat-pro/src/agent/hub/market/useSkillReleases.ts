import {reactive} from 'vue'
import {AiSkillPackageService, type SkillReleaseEntity} from '@loncra/client/ai'

// 模块级共享缓存：skill 域内所有市场/卡片共用一份 release 数据（跨组件实例）
const releaseCache = reactive(new Map<number, SkillReleaseEntity[]>())
const inflight = new Map<number, Promise<void>>()
const releaseService = new AiSkillPackageService()

export function ensureReleases(packageId: number): Promise<void> {
    if (releaseCache.has(packageId)) {
        return Promise.resolve()
    }
    const pending = inflight.get(packageId)
    if (pending != null) {
        return pending
    }
    const promise = releaseService.listReleases(packageId)
        .then((result) => {
            releaseCache.set(packageId, result.data ?? [])
        })
        .finally(() => {
            inflight.delete(packageId)
        })
    inflight.set(packageId, promise)
    return promise
}

export function releaseEntriesOf(packageId: number): SkillReleaseEntity[] {
    return releaseCache.get(packageId) ?? []
}

export function isReleasesLoaded(packageId: number): boolean {
    return releaseCache.has(packageId)
}

export function releaseOptionsOf(packageId: number): { label: string; value: string }[] {
    return releaseEntriesOf(packageId)
        .filter((item) => item.releaseVersion != null)
        .map((item) => ({label: item.releaseVersion!, value: item.releaseVersion!}))
}
