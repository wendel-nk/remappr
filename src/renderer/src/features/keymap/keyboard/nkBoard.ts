// Pattern check: no GoF pattern (-) — rejected — maps a keyboard's reported
// name to which NovelKeys board it is, and that board to its case and caps;
// pure functions over two small tables, no abstraction warranted.
//
// The NovelKeys cap style ('nk65' in the settings) draws each board in its
// own stock caps and case: an NK65 in the NK65v2's charcoal caps and frosted
// case, a Classic TKL in its cream and greige caps and beige case. Any other
// keyboard gets the NK65v2 caps alone.
import type { CapStyle } from '@/stores/userSettingsStore'
import {
    CLASSIC_CASE,
    CLASSIC_KEYS_EXTENT,
    isClassicGreigePosition,
    isClassicTklName,
} from './classicTkl/classicTkl'
import {
    isNk65AccentUsage,
    isNk65Name,
    NK65_CASE,
    NK65_KEYS_EXTENT,
} from './nk65/nk65'

export type NkBoard = 'nk65' | 'classicTkl' | 'other'

/** Which NovelKeys board a keyboard's reported name is. */
export function nkBoardFor(name: string | undefined): NkBoard {
    if (isNk65Name(name)) return 'nk65'
    if (isClassicTklName(name)) return 'classicTkl'
    return 'other'
}

export interface CaseBezels {
    side: number
    top: number
    bottom: number
}

/** A board's case bezels in key units (U); none for a board drawn without
 *  a case. */
export function caseBezels(board: NkBoard): CaseBezels | null {
    if (board === 'nk65') return NK65_CASE
    if (board === 'classicTkl') return CLASSIC_CASE
    return null
}

export interface KeysExtent {
    w: number
    h: number
}

/** How far a board's keys reach, in key units (U), known before its layout
 *  has loaded: its box is sized to it, so the board doesn't jump when the
 *  keys arrive. None for a keyboard that isn't a NovelKeys board. */
export function keysExtent(board: NkBoard): KeysExtent | null {
    if (board === 'nk65') return NK65_KEYS_EXTENT
    if (board === 'classicTkl') return CLASSIC_KEYS_EXTENT
    return null
}

/** The caps a key is drawn in: a cap style from the settings, or the
 *  Classic TKL's stock caps, which the NovelKeys style draws on that board. */
export type CapLook = CapStyle | 'classic'

export function capLookFor(capStyle: CapStyle, board: NkBoard): CapLook {
    return capStyle === 'nk65' && board === 'classicTkl' ? 'classic' : capStyle
}

/** Which caps on a board are the set's second colour, from what each
 *  position sends on the base layer: the NK65v2's berry Esc and Enter, the
 *  Classic TKL's greige keys. */
export function capAccentFor(
    board: NkBoard,
): (baseUsage: number | undefined) => boolean {
    return board === 'classicTkl' ? isClassicGreigePosition : isNk65AccentUsage
}
