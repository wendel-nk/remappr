// Pattern check: no GoF pattern (-) — rejected — a lookup table from HID usage to
// the printed legend of the stock NK65v2 keycaps, plus the case's proportions;
// pure data and mapping, no abstraction warranted.
//
// The NK65v2 cap style draws keys the way the stock NK65v2 caps are printed
// (measured from the Berry NK65v2 product photo): letters top-left, two-symbol
// keys stacked, modifiers as an icon over a word, nav keys as icons alone. Keys
// the stock set has no printing for (F-keys, layer keys, macros…) fall back to
// Remappr's own text, set the same way: white, top-left. The faces that draw
// these live in Nk65Legend.tsx; the case in Nk65Case.tsx.
import { isValidElement, type ReactNode } from 'react'
import { HID_USAGE_BY_CANONICAL } from '@firmware/catalog/entries'
import { hidUsagePageAndIdFromUsage } from '@/lib/actions/hidUsages'

export type IconName =
    | 'esc'
    | 'tab'
    | 'caps'
    | 'shift'
    | 'bksp'
    | 'del'
    | 'enter'
    | 'pgup'
    | 'pgdn'
    | 'menu'
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'ctrl'
    | 'super'
    | 'cmd'
    | 'alt'
    | 'volup'
    | 'voldn'
    | 'mute'
    | 'playpause'
    | 'prev'
    | 'next'
    | 'stop'
    | 'ffwd'
    | 'rewind'
    | 'brup'
    | 'brdn'

/** A keypad arrow, printed small under its number. */
export type PadArrow = 'up' | 'down' | 'left' | 'right'

/** How a stock cap is printed. Sizes are fractions of one key unit (U). */
export type Nk65Legend =
    | { kind: 'alpha'; text: string }
    | { kind: 'dual'; top: string; bottom: string }
    | { kind: 'row'; icon: IconName; word: string }
    | { kind: 'stack'; icon: IconName; word: string }
    | { kind: 'icon'; icon: IconName }
    /** a keypad key: its number or symbol at the size of a letter, and
     *  what it does with Num Lock off small on a second line */
    | { kind: 'pad'; main: string; sub?: string; arrow?: PadArrow }
    | { kind: 'blank' }

/** Each two-symbol key's shifted symbol, by its own (the NK65v2 and Classic
 *  TKL sets both print it over the key's own). */
export const SHIFTED: Record<string, string> = {
    '1': '!',
    '2': '@',
    '3': '#',
    '4': '$',
    '5': '%',
    '6': '^',
    '7': '&',
    '8': '*',
    '9': '(',
    '0': ')',
    '-': '_',
    '=': '+',
    '[': '{',
    ']': '}',
    '\\': '|',
    ';': ':',
    "'": '"',
    ',': '<',
    '.': '>',
    '/': '?',
    '`': '~',
}

const char = (c: string): Nk65Legend =>
    SHIFTED[c]
        ? { kind: 'dual', top: SHIFTED[c], bottom: c }
        : { kind: 'alpha', text: c }

const ROW = (icon: IconName, word: string): Nk65Legend => ({
    kind: 'row',
    icon,
    word,
})
const STACK = (icon: IconName, word: string): Nk65Legend => ({
    kind: 'stack',
    icon,
    word,
})
const ICON = (icon: IconName): Nk65Legend => ({ kind: 'icon', icon })

/** The keypad (HID keyboard page 0x07), by usage id: each key's number or
 *  symbol, and its second function (an arrow, or a word). Shared with the
 *  Classic TKL caps so both styles set the keypad the same way. */
export const KEYPAD: Readonly<
    Record<number, { main: string; sub?: string; arrow?: PadArrow }>
> = {
    0x54: { main: '/' },
    0x55: { main: '*' },
    0x56: { main: '-' },
    0x57: { main: '+' },
    0x59: { main: '1', sub: 'End' },
    0x5a: { main: '2', arrow: 'down' },
    0x5b: { main: '3', sub: 'PgDn' },
    0x5c: { main: '4', arrow: 'left' },
    0x5d: { main: '5' },
    0x5e: { main: '6', arrow: 'right' },
    0x5f: { main: '7', sub: 'Home' },
    0x60: { main: '8', arrow: 'up' },
    0x61: { main: '9', sub: 'PgUp' },
    0x62: { main: '0', sub: 'Ins' },
    0x63: { main: '.', sub: 'Del' },
    0x67: { main: '=' },
    0x85: { main: ',' },
}

/** The media keys (HID consumer page 0x0C), by usage id: a flat line icon
 *  each, drawn like the caps' other icons. Shared with the Classic TKL caps. */
export const MEDIA_ICONS: Readonly<Record<number, IconName>> = {
    0xcd: 'playpause',
    0xb0: 'playpause', // Play, which the catalog folds into Play / pause
    0xb1: 'playpause', // Pause, likewise
    0xb5: 'next',
    0xb6: 'prev',
    0xb7: 'stop',
    0xcc: 'stop', // Stop/Eject, folded into Stop
    0xb3: 'ffwd',
    0xb4: 'rewind',
    0xe2: 'mute',
    0xe9: 'volup',
    0xea: 'voldn',
    0x6f: 'brup',
    0x70: 'brdn',
}

// HID keyboard page (0x07) usage id → printed legend.
const KEYBOARD_PAGE: Record<number, Nk65Legend> = {
    0x29: ICON('esc'),
    0x2a: ROW('bksp', 'Backspace'),
    0x4c: ICON('del'),
    0x2b: ROW('tab', 'Tab'),
    0x4b: ICON('pgup'),
    0x39: ROW('caps', 'Caps'),
    0x28: ROW('enter', 'Enter'),
    0x4e: ICON('pgdn'),
    0xe1: ROW('shift', 'Shift'),
    0xe5: ROW('shift', 'Shift'),
    0x52: ICON('up'),
    0x51: ICON('down'),
    0x50: ICON('left'),
    0x4f: ICON('right'),
    0x65: ICON('menu'),
    0xe0: STACK('ctrl', 'Control'),
    0xe4: STACK('ctrl', 'Control'),
    0xe3: STACK('super', 'Super'),
    0xe7: STACK('super', 'Super'),
    0xe2: STACK('alt', 'Alt'),
    0xe6: STACK('alt', 'Alt'),
    0x2c: { kind: 'blank' },
    0x7f: ICON('mute'),
    0x80: ICON('volup'),
    0x81: ICON('voldn'),
}
'-=[]\\'.split('').forEach((c, i) => (KEYBOARD_PAGE[0x2d + i] = char(c)))
";'`,./".split('').forEach((c, i) => (KEYBOARD_PAGE[0x33 + i] = char(c)))
'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    .split('')
    .forEach((c, i) => (KEYBOARD_PAGE[0x04 + i] = char(c)))
'1234567890'.split('').forEach((c, i) => (KEYBOARD_PAGE[0x1e + i] = char(c)))
for (const [id, pad] of Object.entries(KEYPAD))
    KEYBOARD_PAGE[Number(id)] = { kind: 'pad', ...pad }
KEYBOARD_PAGE[0x58] = ROW('enter', 'Enter') // Keypad Enter

// HID consumer page (0x0C) usage id → printed legend.
const CONSUMER_PAGE: Record<number, Nk65Legend> = {}
for (const [id, icon] of Object.entries(MEDIA_ICONS))
    CONSUMER_PAGE[Number(id)] = ICON(icon)

/** The stock legend for a plain HID usage (modifier bits ignored), if the
 *  NK65v2 set prints one. */
export function nk65LegendFor(
    usage: number | undefined,
): Nk65Legend | undefined {
    if (usage == null) return undefined
    const [page, id] = hidUsagePageAndIdFromUsage(usage)
    if ((page & 0xff) === 0x07) return KEYBOARD_PAGE[id]
    if ((page & 0xff) === 0x0c) return CONSUMER_PAGE[id]
    return undefined
}

/** The stock printing for a key in the catalog, found by its canonical id:
 *  the picker's values are the firmware's own codes (HID usages on ZMK, QMK
 *  keycodes on QMK and Vial), so the value alone can't say which key it is.
 *  A chord has none, or "!" would look like "1": shifted symbols have ids of
 *  their own, and a value with modifier flags in its top byte (ZMK) is one. */
export function nk65LegendForEntry(
    entryId: string | undefined,
    value?: number,
): Nk65Legend | undefined {
    if (value != null && value >>> 24 !== 0) return undefined
    const usage = entryId ? HID_USAGE_BY_CANONICAL.get(entryId) : undefined
    return usage ? nk65LegendFor((usage.page << 16) | usage.usage) : undefined
}

/** Whether a keyboard's reported name is one of the NK65s (VIA's "NK65" and
 *  "NK65B", ZMK's "NK65 Gen2", the demo's "NK65v2"), whose boards are drawn
 *  in the NK65v2 case. Other NovelKeys boards, such as ZMK's "NK Classic
 *  TKL", get the caps alone. */
export function isNk65Name(name: string | undefined): boolean {
    return /nk[\s_-]?65/i.test(name ?? '')
}

/** Esc and Enter: the caps the Berry set colours. */
export function isNk65AccentUsage(usage: number | undefined): boolean {
    if (usage == null) return false
    const [page, id] = hidUsagePageAndIdFromUsage(usage)
    return (page & 0xff) === 0x07 && (id === 0x29 || id === 0x28)
}

export const ICON_ONLY: Partial<Record<IconName, number>> = {
    esc: 0.32,
    del: 0.34,
    pgup: 0.31,
    pgdn: 0.31,
    menu: 0.28,
    up: 0.24,
    down: 0.24,
    left: 0.24,
    right: 0.24,
    volup: 0.3,
    voldn: 0.3,
    mute: 0.3,
    playpause: 0.3,
    prev: 0.28,
    next: 0.28,
    stop: 0.24,
    ffwd: 0.3,
    rewind: 0.3,
    brup: 0.32,
    brdn: 0.32,
}
export const ROW_ICON: Partial<Record<IconName, number>> = {
    bksp: 0.26,
    tab: 0.22,
    caps: 0.22,
    shift: 0.22,
    enter: 0.22,
    esc: 0.22,
    del: 0.26,
}

// NK65v2 caps, after the stock Berry set: charcoal skirt and face, berry Esc
// and Enter. Themes can recolour them through these variables.
export const NK65_CAP = {
    skirt: 'var(--nk-cap-skirt, #2B2F35)',
    face: 'var(--nk-cap-face, #474D55)',
    accentSkirt: 'var(--nk-cap-accent-skirt, #84245F)',
    accentFace: 'var(--nk-cap-accent-face, #AB3486)',
    legend: 'var(--nk-cap-legend, #F2F3F5)',
    thru: 'var(--nk-cap-thru, #B8BCC2)',
    pressed: 'var(--nk-cap-pressed, #0077AD)',
    select: 'var(--nk-cap-select, #FFBE00)',
}

/** Legend text set like the caps' printing: Readex Pro, semibold. */
export const NK65_LEGEND_FONT = "'Readex Pro', Inter, system-ui, sans-serif"

/** For a tap-hold, the stock legend of the tap key, simplified so the HOLD
 *  label fits along the bottom edge of the face. */
export function nk65TapLegend(legend: Nk65Legend): Nk65Legend {
    if (legend.kind === 'dual') return { kind: 'alpha', text: legend.bottom }
    if (legend.kind === 'stack') return ROW(legend.icon, legend.word)
    if (legend.kind === 'pad') return { kind: 'alpha', text: legend.main }
    return legend
}

/** Text length of a simple legend node: a string, or an element wrapping one
 *  (a tap-hold's tap is a node). Undefined for anything richer. */
export function legendTextLength(node: ReactNode): number | undefined {
    if (typeof node === 'string' || typeof node === 'number')
        return String(node).length
    if (isValidElement<{ children?: ReactNode }>(node))
        return legendTextLength(node.props.children)
    return undefined
}

/** Bezel sizes of the NK65v2 case in key units (U), for fitting the board
 *  with its case on screen. */
export const NK65_CASE = { side: 0.36, top: 1.0, bottom: 0.5 }

/** An NK65's keys span this many key units (U): the NK65v2's on ZMK and
 *  every NK65's VIA definition. */
export const NK65_KEYS_EXTENT = { w: 16, h: 5 }
