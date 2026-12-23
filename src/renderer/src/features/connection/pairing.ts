// pattern-check: skip — pure ordering helpers + one localStorage key, no abstraction
//
// Which browser picker "Pair new device" opens, so nobody has to know how
// their keyboard talks. A page can't see a keyboard before it is picked, and
// each kind (raw HID, serial, Bluetooth) has its own picker, so the kinds are
// offered in the likeliest order instead: the kind that last worked in this
// browser, then raw HID (QMK / VIA, which NovelKeys boards use), serial (ZMK)
// and Bluetooth.
//
// The next picker waits for a click of its own. Chromium would let one click
// open both if the first closed within about 5 seconds, but then it would
// depend on how fast someone reads the list, and anyone who closed it on
// purpose would get a second one they didn't ask for.
import type { TransportFactory } from '@/transport/types'

export type PairKind = TransportFactory['communication']

/** How a trip through the browser's picker ended. */
export type PairOutcome = 'paired' | 'cancelled' | 'failed'

const DEFAULT_ORDER: readonly PairKind[] = ['hid', 'serial', 'ble']
const LAST_KIND_KEY = 'remappr.pair-kind'

export function pairingOrder(
    transports: readonly TransportFactory[],
    lastKind: PairKind | null,
): TransportFactory[] {
    const rank = (t: TransportFactory): number =>
        t.communication === lastKind
            ? -1
            : DEFAULT_ORDER.indexOf(t.communication)
    return [...transports].sort((a, b) => rank(a) - rank(b))
}

/** The kind to offer after `tried` didn't list the keyboard; none when it is
 *  the only one. Goes round, so a slip can always be undone. */
export function nextToTry(
    order: readonly TransportFactory[],
    tried: TransportFactory,
): TransportFactory | null {
    if (order.length < 2) return null
    return order[(order.indexOf(tried) + 1) % order.length]
}

/** A picker trip that didn't end with a connected keyboard. */
export interface PairMiss {
    tried: TransportFactory
    outcome: Exclude<PairOutcome, 'paired'>
}

export interface PairOffer {
    /** What "Pair new device" opens. */
    pair: TransportFactory
    /** What "My keyboard wasn't listed" opens. Only after a picker was closed
     *  without a pick: a keyboard that was picked but wouldn't open (in use, no
     *  permission) was in the right list, so there it's trying again that
     *  leads. */
    other: TransportFactory | null
}

export function pairOffer(
    order: readonly TransportFactory[],
    miss: PairMiss | null,
): PairOffer {
    if (!miss) return { pair: order[0], other: null }
    return {
        pair: miss.tried,
        other:
            miss.outcome === 'cancelled' ? nextToTry(order, miss.tried) : null,
    }
}

export function loadLastPairKind(): PairKind | null {
    try {
        const kind = localStorage.getItem(LAST_KIND_KEY)
        return DEFAULT_ORDER.find((k) => k === kind) ?? null
    } catch {
        return null
    }
}

export function saveLastPairKind(kind: PairKind): void {
    try {
        localStorage.setItem(LAST_KIND_KEY, kind)
    } catch {
        /* storage unavailable — the default order still works */
    }
}
