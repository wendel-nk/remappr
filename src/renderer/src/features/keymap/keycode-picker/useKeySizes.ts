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
import type { CatalogEntry } from '@firmware/catalog/types'
import type { Keymap } from '@firmware/types'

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

/** Each canonical key id on the base layer → its size there. A key bound
 *  to more than one position takes the biggest (Enter on a spare 1U key
 *  doesn't shrink the real Enter). */
export function boardKeySizes(
    keymap: Keymap | undefined,
): Map<string, KeySize> {
    const sizes = new Map<string, KeySize>()
    if (!keymap) return sizes
    const layout = keymap.layouts[keymap.activeLayoutId] ?? keymap.layouts[0]
    const base = keymap.layers[0]
    if (!layout || !base) return sizes
    base.keys.forEach((action, i) => {
        const key = layout.keys[i]
        const id = action?.canonicalId
        if (!key || !id) return
        const had = sizes.get(id)
        if (had && had.w * had.h >= key.w * key.h) return
        sizes.set(id, { w: key.w, h: key.h })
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
    const w = (entry.w ?? 100) / 100
    const h = (entry.h ?? 100) / 100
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
    const onBoard = useMemo(() => boardKeySizes(keymap), [keymap])
    const u =
        boardU == null
            ? DEFAULT_PICKER_U
            : Math.min(MAX_PICKER_U, Math.max(MIN_PICKER_U, boardU))
    return { onBoard, u }
}
