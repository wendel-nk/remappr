// Pattern check: no GoF pattern (-) — rejected — lookup tables from HID usage to
// the printed legends and cap colours of the stock Classic TKL keycaps, plus
// the case's proportions and plate geometry; pure data and mapping, no
// abstraction warranted.
//
// A connected NK Classic TKL is drawn the way its stock caps are printed,
// after the flat lay drawn from the Classic TKL product photo: cream caps
// with letters top-left and two-symbol keys stacked; greige caps for Esc,
// F5–F8, the modifiers, the page keys and the arrows; small words for the
// rest. Keys the set has no printing for (F13, media keys, macros, layer
// keys…) fall back to Remappr's own text, set the same way. The faces that
// draw these live in ClassicLegend.tsx; the case in ClassicCase.tsx.
import { HID_USAGE_BY_CANONICAL } from '@firmware/catalog/entries'
import { hidUsagePageAndIdFromUsage } from '@/lib/actions/hidUsages'
import {
    type IconName,
    type PadArrow,
    KEYPAD,
    MEDIA_ICONS,
    NK65_CAP,
    SHIFTED,
} from '../nk65/nk65'

/** The caps' printed arrows. Tab's has a bar at each end, one per line. */
export type ClassicIcon =
    | 'bksp'
    | 'enter'
    | 'shift'
    | 'tabl'
    | 'tabr'
    | 'up'
    | 'down'
    | 'left'
    | 'right'

/** How a stock Classic TKL cap is printed. */
export type ClassicLegend =
    /** a letter, top left */
    | { kind: 'alpha'; text: string }
    /** a number or symbol key: its shifted symbol over its own */
    | { kind: 'dual'; top: string; bottom: string }
    /** a word on the left, centred top to bottom (Esc, F1, Control) */
    | { kind: 'word'; word: string }
    /** a word in the middle of the cap (the page keys) */
    | { kind: 'centered'; word: string }
    /** an arrow and a word in a row (Backspace, Enter, Shift) */
    | { kind: 'row'; icon: ClassicIcon; word: string }
    /** two words, one over the other (Caps Lock) */
    | { kind: 'lines'; lines: [string, string] }
    /** Tab: its word between a left and a right arrow */
    | { kind: 'tab'; word: string }
    /** an arrow alone (the arrow keys) */
    | { kind: 'icon'; icon: ClassicIcon }
    /** a keypad key: its number at the size of a letter, its second
     *  function small on a second line (as on the NK65v2 caps) */
    | { kind: 'pad'; main: string; sub?: string; arrow?: PadArrow }
    /** a media key: the same flat line icon the NK65v2 caps draw */
    | { kind: 'media'; icon: IconName }
    /** nothing printed (Space) */
    | { kind: 'blank' }

const char = (c: string): ClassicLegend =>
    SHIFTED[c]
        ? { kind: 'dual', top: SHIFTED[c], bottom: c }
        : { kind: 'alpha', text: c }
const WORD = (word: string): ClassicLegend => ({ kind: 'word', word })
const CENTERED = (word: string): ClassicLegend => ({ kind: 'centered', word })
const ROW = (icon: ClassicIcon, word: string): ClassicLegend => ({
    kind: 'row',
    icon,
    word,
})
const ICON = (icon: ClassicIcon): ClassicLegend => ({ kind: 'icon', icon })

// HID keyboard page (0x07) usage id → printed legend. The set prints no
// keypad or media keys; those get the flat legends the NK65v2 caps use.
const KEYBOARD_PAGE: Record<number, ClassicLegend> = {
    0x29: WORD('Esc'),
    0xe0: WORD('Control'),
    0xe4: WORD('Control'),
    0xe3: WORD('Sys'),
    0xe7: WORD('Sys'),
    0xe2: WORD('Alt'),
    0xe6: WORD('Alt'),
    0x46: CENTERED('Print'),
    0x47: CENTERED('Lock'),
    0x48: CENTERED('Pause'),
    0x49: CENTERED('Insert'),
    0x4a: CENTERED('Home'),
    0x4b: CENTERED('PgUp'),
    0x4c: CENTERED('Delete'),
    0x4d: CENTERED('End'),
    0x4e: CENTERED('PgDn'),
    0x2a: ROW('bksp', 'Backspace'),
    0x28: ROW('enter', 'Enter'),
    0xe1: ROW('shift', 'Shift'),
    0xe5: ROW('shift', 'Shift'),
    0x2b: { kind: 'tab', word: 'Tab' },
    0x39: { kind: 'lines', lines: ['Caps', 'Lock'] },
    0x52: ICON('up'),
    0x51: ICON('down'),
    0x50: ICON('left'),
    0x4f: ICON('right'),
    0x2c: { kind: 'blank' },
}
'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    .split('')
    .forEach((c, i) => (KEYBOARD_PAGE[0x04 + i] = char(c)))
'1234567890'.split('').forEach((c, i) => (KEYBOARD_PAGE[0x1e + i] = char(c)))
'-=[]\\'.split('').forEach((c, i) => (KEYBOARD_PAGE[0x2d + i] = char(c)))
";'`,./".split('').forEach((c, i) => (KEYBOARD_PAGE[0x33 + i] = char(c)))
for (let i = 0; i < 12; i++) KEYBOARD_PAGE[0x3a + i] = WORD(`F${i + 1}`)
for (const [id, pad] of Object.entries(KEYPAD))
    KEYBOARD_PAGE[Number(id)] = { kind: 'pad', ...pad }
KEYBOARD_PAGE[0x58] = ROW('enter', 'Enter') // Keypad Enter
KEYBOARD_PAGE[0x7f] = { kind: 'media', icon: 'mute' }
KEYBOARD_PAGE[0x80] = { kind: 'media', icon: 'volup' }
KEYBOARD_PAGE[0x81] = { kind: 'media', icon: 'voldn' }

const keyboardId = (usage: number | undefined): number | undefined => {
    if (usage == null) return undefined
    const [page, id] = hidUsagePageAndIdFromUsage(usage)
    return (page & 0xff) === 0x07 ? id : undefined
}

/** The stock legend for a plain HID usage (modifier bits ignored), if the
 *  Classic TKL set prints one. */
export function classicLegendFor(
    usage: number | undefined,
): ClassicLegend | undefined {
    if (usage == null) return undefined
    const [page, id] = hidUsagePageAndIdFromUsage(usage)
    if ((page & 0xff) === 0x07) return KEYBOARD_PAGE[id]
    if ((page & 0xff) === 0x0c && MEDIA_ICONS[id])
        return { kind: 'media', icon: MEDIA_ICONS[id] }
    return undefined
}

/** The stock printing for a key in the catalog, found by its canonical id
 *  (see nk65LegendForEntry: a chord has none, so "!" never looks like "1"). */
export function classicLegendForEntry(
    entryId: string | undefined,
    value?: number,
): ClassicLegend | undefined {
    const usage = classicUsageForEntry(entryId, value)
    return usage == null ? undefined : classicLegendFor(usage)
}

/** A catalog key's plain HID usage, page-encoded; none for a chord. */
export function classicUsageForEntry(
    entryId: string | undefined,
    value?: number,
): number | undefined {
    if (value != null && value >>> 24 !== 0) return undefined
    const usage = entryId ? HID_USAGE_BY_CANONICAL.get(entryId) : undefined
    return usage ? (usage.page << 16) | usage.usage : undefined
}

// The greige caps: Esc, F5–F8, Backspace, Tab, Caps Lock, Enter, the
// modifiers, the page keys and the arrows.
const GREIGE = new Set<number>([
    0x29, 0x2a, 0x2b, 0x39, 0x28, 0x3e, 0x3f, 0x40, 0x41, 0x4f, 0x50, 0x51,
    0x52,
])
for (let id = 0xe0; id <= 0xe7; id++) GREIGE.add(id)
for (let id = 0x46; id <= 0x4e; id++) GREIGE.add(id)

/** Whether the set's cap for this HID usage is greige (else cream). */
export function isClassicGreigeUsage(usage: number | undefined): boolean {
    const id = keyboardId(usage)
    return id != null && GREIGE.has(id)
}

/** Whether a key on the board has a greige cap, from what its position
 *  sends on the base layer. A position that sends no key (the Fn key, which
 *  changes layer) is greige too, as the Fn cap is. */
export function isClassicGreigePosition(
    baseUsage: number | undefined,
): boolean {
    return baseUsage == null || isClassicGreigeUsage(baseUsage)
}

/** Whether a keyboard's reported name is the NK Classic TKL (ZMK's "NK
 *  Classic TKL", or VIA's name for it). */
export function isClassicTklName(name: string | undefined): boolean {
    return /classic[\s_-]*tkl/i.test(name ?? '')
}

// Classic TKL caps, after the stock set: cream and greige caps with dark
// legends. Themes can recolour them through these variables. A pressed or
// picked key looks as it does on the NK65v2 caps.
export const CLASSIC_CAP = {
    skirt: 'var(--nk-classic-skirt, #D6CFBF)',
    face: 'var(--nk-classic-face, #F1EEE5)',
    greigeSkirt: 'var(--nk-classic-greige-skirt, #B8AF97)',
    greigeFace: 'var(--nk-classic-greige-face, #D3CEBA)',
    legend: 'var(--nk-classic-legend, #33312C)',
    thru: 'var(--nk-classic-thru, #5F594B)',
    pressed: NK65_CAP.pressed,
    select: NK65_CAP.select,
}

/** Legend text set like the caps' printing: Helvetica, medium. */
export const CLASSIC_LEGEND_FONT =
    "'Helvetica Neue', Helvetica, Arial, sans-serif"

/** Symbols Helvetica sets small that the caps print larger. */
export const CLASSIC_GLYPH_SCALE: Record<string, number> = {
    '~': 1.5,
    '^': 1.35,
    '*': 1.3,
}

/** For a tap-hold, the stock legend of the tap key, simplified so the HOLD
 *  label fits along the bottom edge of the face. */
export function classicTapLegend(legend: ClassicLegend): ClassicLegend {
    if (legend.kind === 'dual') return { kind: 'alpha', text: legend.bottom }
    if (legend.kind === 'tab') return WORD(legend.word)
    if (legend.kind === 'pad') return { kind: 'alpha', text: legend.main }
    return legend
}

/** Bezel sizes of the Classic TKL case in key units (U), for fitting the
 *  board with its case on screen. The top bezel carries the badge. */
export const CLASSIC_CASE = { side: 0.28, top: 1.33, bottom: 0.55 }

/** The Classic TKL's keys span this many key units (U), F-row gap included:
 *  the same on ZMK and in its VIA definitions (ANSI and ISO). */
export const CLASSIC_KEYS_EXTENT = { w: 18.25, h: 6.25 }

/** How far the dark plate shows past the caps around each cluster, in U. */
export const CLASSIC_WELL_GROW = 0.045

interface CellLike {
    x: number
    y: number
    width: number
    height: number
}

export interface UnitRect {
    x: number
    y: number
    width: number
    height: number
}

const EPS = 1e-3
const near = (a: number, b: number): boolean => Math.abs(a - b) < EPS

/** The plate: one dark block per cluster of touching keys, so the case shows
 *  between the clusters (the F-row groups, the main block, the nav cluster,
 *  the arrows). Keys that touch along a row make a run; a run exactly below
 *  one of the same span joins it. In key units. */
export function classicWells(keys: readonly CellLike[]): UnitRect[] {
    const rows = new Map<string, { y: number; h: number; spans: number[][] }>()
    for (const k of keys) {
        const key = `${k.y.toFixed(3)}:${k.height.toFixed(3)}`
        const row = rows.get(key) ?? { y: k.y, h: k.height, spans: [] }
        row.spans.push([k.x, k.x + k.width])
        rows.set(key, row)
    }
    // [left, right, top, bottom]
    const rects: number[][] = []
    const ordered = [...rows.values()].sort((a, b) => a.y - b.y || a.h - b.h)
    for (const { y, h, spans } of ordered) {
        const runs: number[][] = []
        for (const [a, b] of spans.sort((p, q) => p[0] - q[0])) {
            const last = runs[runs.length - 1]
            if (last && near(last[1], a)) last[1] = b
            else runs.push([a, b])
        }
        for (const [a, b] of runs) {
            const above = rects.find(
                (r) => near(r[0], a) && near(r[1], b) && near(r[3], y),
            )
            if (above) above[3] = y + h
            else rects.push([a, b, y, y + h])
        }
    }
    return rects.map(([l, r, t, b]) => ({
        x: l,
        y: t,
        width: r - l,
        height: b - t,
    }))
}

/** Where the light bar sits: across the right-hand columns, in the hole
 *  between the nav cluster and the arrows (on the stock layout, under
 *  Delete, End and PgDn). None when the layout leaves no such hole. In key
 *  units. */
export function classicLightBar(keys: readonly CellLike[]): UnitRect | null {
    if (!keys.length) return null
    const right = Math.max(...keys.map((k) => k.x + k.width))
    const spans = keys
        .filter((k) => k.x >= right - 3 - EPS)
        .map((k) => [k.y, k.y + k.height])
        .sort((a, b) => a[0] - b[0])
    if (!spans.length) return null
    let reach = spans[0][1]
    let hole: number[] | null = null
    for (const [top, bottom] of spans.slice(1)) {
        if (top - reach > (hole ? hole[1] - hole[0] : 0)) hole = [reach, top]
        reach = Math.max(reach, bottom)
    }
    if (!hole || hole[1] - hole[0] < 0.75) return null
    return { x: right - 2.96, y: hole[0] + 0.175, width: 2.9, height: 0.19 }
}
