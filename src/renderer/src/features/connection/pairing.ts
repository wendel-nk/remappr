// pattern-check: skip — pure ordering helpers + one localStorage key, no abstraction
//
// Which browser picker "Pair new device" opens, so nobody has to know how
// their keyboard talks. A page can't see a keyboard before it is picked, and
// each kind (raw HID, serial, Bluetooth) has its own picker that needs its own
// click, so the kinds are tried in the likeliest order instead: the kind that
// last worked in this browser, then raw HID (QMK / VIA, which NovelKeys boards
// use), serial (ZMK) and Bluetooth.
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
