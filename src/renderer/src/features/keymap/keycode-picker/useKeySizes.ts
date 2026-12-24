// Pattern check: no GoF pattern (-) — rejected — one memoised selector over
// the keymap store plus a pure size lookup; no abstraction.
//
// How big each key in the picker is drawn: its standard size from the
// catalog (keyboard.json, 100 = 1U; 1U when it has none), and for the keys
// that are bigger than 1U there (Space, Shift, Enter, Backspace, Tab, the
// modifiers…) the size they have on the connected keyboard instead, from the
// base layer and the active physical layout (an NK65's Backspace is 2U, its
// right Shift 1.75U). A 1U key keeps 1U even when it is bound to a big
// position, so rebinding Space to A never draws a 6.25U A. And the px of
// one U: the editor board's own, so the picker's caps match it, kept within
// a range that stays easy to read and tap.
import { useMemo } from 'react'
import useKeymapStore from '@/stores/keymapStore'
import useBoardUnitStore from '@/stores/boardUnitStore'
import useConnectionStore from '@/stores/connectionStore'
import type { CatalogEntry } from '@firmware/catalog/types'
import type { KeycodeCodec } from '@firmware/codec'
import type { KeyAction, Keymap } from '@firmware/types'

export interface KeySize {
    /** Width in key units (U). */
    w: number
    /** Height in key units (U). */
    h: number
}

/** One U in px when no board is on screen (the advanced-key editors). */
export const DEFAULT_PICKER_U = 50
const MIN_PICKER_U = 40
const MAX_PICKER_U = 72

/** Physical layouts and the catalog both count in hundredths of a U. */
const UNITS_PER_U = 100

/** The catalog key a position sends. The QMK family names it on the action;
 *  the others (ZMK, the demo) only carry the usage, which their codec reads. */
function keyIdOf(
    action: KeyAction | undefined,
    codec: KeycodeCodec | undefined,
): string | undefined {
    if (!action) return undefined
    if (action.canonicalId) return action.canonicalId
    const usage = action.label.primaryUsage
    if (usage == null || action.label.holdTap) return undefined
    return codec?.decode(usage)?.canonicalId
}

/** Each canonical key id on the base layer → its size there, in U. A key
 *  bound to more than one position takes the biggest (Enter on a spare 1U
 *  key doesn't shrink the real Enter). */
export function boardKeySizes(
    keymap: Keymap | undefined,
    codec?: KeycodeCodec,
): Map<string, KeySize> {
    const sizes = new Map<string, KeySize>()
    if (!keymap) return sizes
    const layout = keymap.layouts[keymap.activeLayoutId] ?? keymap.layouts[0]
    const base = keymap.layers[0]
    if (!layout || !base) return sizes
    base.keys.forEach((action, i) => {
        const key = layout.keys[i]
        const id = keyIdOf(action, codec)
        if (!key || !id) return
        const w = key.w / UNITS_PER_U
        const h = key.h / UNITS_PER_U
        if (!(w > 0 && h > 0)) return
        const had = sizes.get(id)
        if (had && had.w * had.h >= w * h) return
        sizes.set(id, { w, h })
    })
    return sizes
}

const ONE_U: KeySize = { w: 1, h: 1 }

/** A catalog key's size: the catalog's (1U if none); a key bigger than 1U
 *  there takes its size on the board when it is on the board. */
export function keySizeOf(
    entry: CatalogEntry,
    onBoard: ReadonlyMap<string, KeySize>,
): KeySize {
    const w = (entry.w ?? UNITS_PER_U) / UNITS_PER_U
    const h = (entry.h ?? UNITS_PER_U) / UNITS_PER_U
    if (w === 1 && h === 1) return ONE_U
    return onBoard.get(entry.id) ?? { w, h }
}

/** The picker's key sizes and its px per U. */
export function useKeySizes(): {
    onBoard: Map<string, KeySize>
    u: number
} {
    const keymap = useKeymapStore((s) => s.keymap)
    const boardU = useBoardUnitStore((s) => s.oneU)
    const codec = useConnectionStore((s) => s.service?.codec)
    const onBoard = useMemo(() => boardKeySizes(keymap, codec), [keymap, codec])
    const u =
        boardU == null
            ? DEFAULT_PICKER_U
            : Math.min(MAX_PICKER_U, Math.max(MIN_PICKER_U, boardU))
    return { onBoard, u }
}
