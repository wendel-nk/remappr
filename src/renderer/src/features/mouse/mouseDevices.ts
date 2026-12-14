// Pattern check: no GoF pattern (-) — rejected — plain predicates over the
// NK-M1's HID filters; no state.
//
// Which HID devices are the mouse, its 2.4 GHz receiver, or the mouse in
// update mode. Kept apart from mouseSession so the start page can list mice
// without loading the mouse's protocol and firmware code, which load when
// someone connects (see MouseStartCard).
import {
    BOOTLOADER,
    DEVICES,
    DONGLES,
    type MouseHidFilter,
} from './nkm1/config.js'
import type { MouseHid } from './nkm1/protocol.js'

export const MAIN_FILTERS: MouseHidFilter[] = DEVICES.map((d) => ({
    vendorId: d.vendorId,
    productId: d.productId,
    usagePage: d.usagePage,
    usage: d.usage,
}))
const matches = (d: MouseHid, f: MouseHidFilter): boolean =>
    d.vendorId === f.vendorId &&
    d.productId === f.productId &&
    d.collections.some(
        (c) => c.usagePage === f.usagePage && c.usage === f.usage,
    )
export const isMouse = (d: MouseHid): boolean =>
    MAIN_FILTERS.some((f) => matches(d, f))
export const isReceiver = (d: MouseHid): boolean =>
    DONGLES.some((f) => matches(d, f))
export const isUpdateMode = (d: MouseHid): boolean =>
    BOOTLOADER.some((f) => matches(d, f))

export const hasWebHid = (): boolean =>
    typeof navigator !== 'undefined' && 'hid' in navigator

/** Mice, receivers and mice in update mode this browser already has
 *  permission for: the start page offers them without the chooser. */
export async function grantedMice(): Promise<MouseHid[]> {
    if (!hasWebHid()) return []
    const all = await navigator.hid.getDevices()
    return all.filter((d) => isMouse(d) || isReceiver(d) || isUpdateMode(d))
}
