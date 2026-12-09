import {useDateFormat} from '@loncra/antdv-pro'

/**
 * timeText 未注入时的统一兜底：按 CrudConfigProvider 的 dateTimeFormat 显示绝对时间
 * （宿主可经 antdv-pro 的 CrudConfigProvider 注入格式，未挂 Provider 落默认 `YYYY-MM-DD HH:mm:ss`）。
 * timeText 契约单位是秒，dateTimeFormat 的数字按毫秒解释，此处负责换算。
 */
export function useFallbackTimeText(): (unix?: number) => string {
    const {dateTimeFormat} = useDateFormat()
    return (unix) => (unix == null ? '' : dateTimeFormat(unix * 1000))
}
