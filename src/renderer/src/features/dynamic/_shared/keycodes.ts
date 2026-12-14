// Pattern check: no GoF pattern (-) — rejected — pure conversions between the
// dynamic entries' stored codes and the picker's catalog keys.
//
// Tap dance, combos, key overrides and alt repeat store each key as a 16-bit
// code: a QMK keycode, which for a plain key is its keyboard-page HID usage.
// The picker and the catalog speak the connected firmware's codec values, so
// convert at the boundary (the same rule as dynamicBridge's keyOfUsage /
// usageOfKey, &0xffff).
import { CATALOG } from '@firmware/catalog/entries'
import type { CatalogEntry } from '@firmware/catalog/types'
import type { KeycodeCodec } from '@firmware/codec'
import { hidUsageLongLabel, usageGlyph } from '@/lib/actions/hidUsages'
import { hex16 } from '@/lib/hex'

const HID_PAGE_KEYBOARD = 0x07

const ENTRY_BY_ID = new Map(CATALOG.map((e) => [e.id, e]))

export const rawToPacked = (raw: number): number =>
    raw > 0 && raw < 1 << 16 ? (HID_PAGE_KEYBOARD << 16) | raw : raw

export const packedToRaw = (packed?: number): number => (packed ?? 0) & 0xffff

/** What a stored code is: its catalog key (when the firmware knows it), its
 *  value as the picker shows it, and words for it. */
export interface KeycodeInfo {
    entry?: CatalogEntry
    /** The picker's value for this key (the codec's). */
    value: number
    label: string
    name: string
}

export function keycodeInfo(
    raw: number,
    codec: KeycodeCodec | undefined,
): KeycodeInfo | null {
    if (!raw) return null
    const packed = rawToPacked(raw)
    const decoded = codec?.decode(packed)
    const entry = decoded ? ENTRY_BY_ID.get(decoded.canonicalId) : undefined
    const value = (entry && codec?.encode(entry.id)?.value) ?? packed
    const label = entry?.label || usageGlyph(packed) || hex16(raw)
    const name = entry?.name || hidUsageLongLabel(packed) || label
    return { entry, value, label, name }
}
