export function throttle<T extends (...args: never[]) => void>(fn: T, wait: number) {
    let timer: ReturnType<typeof setTimeout> | undefined
    let last = 0
    let latest: Parameters<T> | undefined
    const run = (args: Parameters<T>) => {
        last = Date.now()
        fn(...args)
    }
    const throttled = (...args: Parameters<T>) => {
        latest = args
        const remaining = wait - (Date.now() - last)
        if (remaining <= 0) {
            if (timer) {
                clearTimeout(timer)
                timer = undefined
            }
            run(args)
            return
        }
        if (!timer) {
            timer = setTimeout(() => {
                timer = undefined
                if (latest) {
                    run(latest)
                }
            }, remaining)
        }
    }
    throttled.cancel = () => {
        if (timer) {
            clearTimeout(timer)
        }
        timer = undefined
        latest = undefined
    }
    return throttled
}
