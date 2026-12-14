// Pattern check: no GoF pattern (-) — rejected — one effect reading the
// firmware's dynamic-entry slots and counting the ones in use.
//
// How many tap dances, combos and key overrides the keyboard has set up, for
// the counts beside each in the Advanced keys list. The firmware keeps each in
// a fixed number of slots and answers one slot at a time; a slot with no keys
// is free. Read again whenever `version` changes (after an edit).
import { useEffect, useState } from 'react'

import type { KeyboardService } from '@firmware'

export interface EntryCounts {
    td?: number
    combo?: number
    ko?: number
}

export function useEntryCounts(
    service: KeyboardService | null,
    version: number,
): EntryCounts {
    const [counts, setCounts] = useState<EntryCounts>({})

    useEffect(() => {
        const api = service?.dynamic
        if (!api) return
        const slots = api.getCounts()
        let cancelled = false
        const used = async <T>(
            n: number,
            get: (i: number) => Promise<T>,
            inUse: (entry: T) => boolean,
        ): Promise<number> => {
            let c = 0
            for (let i = 0; i < n && !cancelled; i++)
                if (inUse(await get(i))) c++
            return c
        }
        void (async (): Promise<void> => {
            const next: EntryCounts = {}
            try {
                next.td = await used(
                    slots.tapDance,
                    (i) => api.getTapDance(i),
                    (e) =>
                        !!(e.onTap || e.onHold || e.onDoubleTap || e.onTapHold),
                )
                next.combo = await used(
                    slots.combo,
                    (i) => api.getCombo(i),
                    (e) => e.keys.some((k) => k !== 0),
                )
                next.ko = await used(
                    slots.keyOverride,
                    (i) => api.getKeyOverride(i),
                    (e) => e.trigger !== 0,
                )
            } catch (error) {
                console.warn('Advanced key counts could not be read', error)
            }
            if (!cancelled) setCounts(next)
        })()
        return (): void => {
            cancelled = true
        }
    }, [service, version])

    return counts
}
