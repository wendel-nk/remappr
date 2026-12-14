import { describe, expect, it } from 'vitest'

import { qmkCodec } from '@firmware/clients/qmk/codec'
import {
    classicLegendFor,
    classicLegendForEntry,
    classicLightBar,
    classicTapLegend,
    classicWells,
    isClassicGreigePosition,
    isClassicGreigeUsage,
    isClassicTklName,
} from './classicTkl'

const kb = (id: number): number => (0x07 << 16) | id

interface Key {
    x: number
    y: number
    width: number
    height: number
    /** Keyboard usage id; null for Fn, which changes layer. */
    id: number | null
}
const key = (y: number, x: number, width: number, id: number | null): Key => ({
    x,
    y,
    width,
    height: 1,
    id,
})
const run = (y: number, x: number, ids: number[]): Key[] =>
    ids.map((id, i) => key(y, x + i, 1, id))
const from = (id: number, n: number): number[] =>
    Array.from({ length: n }, (_, i) => id + i)

// The stock Classic TKL, from NovelKeys' own layout for its firmware.
const STOCK: Key[] = [
    key(0, 0, 1, 0x29),
    ...run(0, 2, from(0x3a, 4)),
    ...run(0, 6.5, from(0x3e, 4)),
    ...run(0, 11, from(0x42, 4)),
    ...run(0, 15.25, from(0x46, 3)),
    ...run(1.25, 0, [0x35, ...from(0x1e, 10), 0x2d, 0x2e]),
    key(1.25, 13, 2, 0x2a),
    ...run(1.25, 15.25, from(0x49, 3)),
    key(2.25, 0, 1.5, 0x2b),
    ...run(
        2.25,
        1.5,
        [
            0x14, 0x1a, 0x08, 0x15, 0x17, 0x1c, 0x18, 0x0c, 0x12, 0x13, 0x2f,
            0x30,
        ],
    ),
    key(2.25, 13.5, 1.5, 0x31),
    ...run(2.25, 15.25, from(0x4c, 3)),
    key(3.25, 0, 1.75, 0x39),
    ...run(
        3.25,
        1.75,
        [0x04, 0x16, 0x07, 0x09, 0x0a, 0x0b, 0x0d, 0x0e, 0x0f, 0x33, 0x34],
    ),
    key(3.25, 12.75, 2.25, 0x28),
    key(4.25, 0, 2.25, 0xe1),
    ...run(
        4.25,
        2.25,
        [0x1d, 0x1b, 0x06, 0x19, 0x05, 0x11, 0x10, 0x36, 0x37, 0x38],
    ),
    key(4.25, 12.25, 2.75, 0xe5),
    key(4.25, 16.25, 1, 0x52),
    key(5.25, 0, 1.5, 0xe0),
    key(5.25, 1.5, 1, 0xe3),
    key(5.25, 2.5, 1.5, 0xe2),
    key(5.25, 4, 7, 0x2c),
    key(5.25, 11, 1.5, 0xe6),
    key(5.25, 12.5, 1, null),
    key(5.25, 13.5, 1.5, 0xe4),
    ...run(5.25, 15.25, [0x50, 0x51, 0x4f]),
]

describe('the stock layout fixture', () => {
    it('is the 86-key board, 18.25 by 6.25 units', () => {
        expect(STOCK).toHaveLength(86)
        expect(Math.max(...STOCK.map((k) => k.x + k.width))).toBe(18.25)
        expect(Math.max(...STOCK.map((k) => k.y + k.height))).toBe(6.25)
    })
})

describe('classicLegendFor', () => {
    it('prints every stock key that sends one', () => {
        for (const k of STOCK) {
            if (k.id != null) expect(classicLegendFor(kb(k.id))).toBeDefined()
        }
    })

    it('prints letters, stacked symbols and words as the caps do', () => {
        expect(classicLegendFor(kb(0x04))).toEqual({ kind: 'alpha', text: 'A' })
        expect(classicLegendFor(kb(0x1e))).toEqual({
            kind: 'dual',
            top: '!',
            bottom: '1',
        })
        expect(classicLegendFor(kb(0x35))).toEqual({
            kind: 'dual',
            top: '~',
            bottom: '`',
        })
        expect(classicLegendFor(kb(0x29))).toEqual({
            kind: 'word',
            word: 'Esc',
        })
        expect(classicLegendFor(kb(0x45))).toEqual({
            kind: 'word',
            word: 'F12',
        })
        expect(classicLegendFor(kb(0xe3))).toEqual({
            kind: 'word',
            word: 'Sys',
        })
        expect(classicLegendFor(kb(0x4b))).toEqual({
            kind: 'centered',
            word: 'PgUp',
        })
        expect(classicLegendFor(kb(0x2a))).toEqual({
            kind: 'row',
            icon: 'bksp',
            word: 'Backspace',
        })
        expect(classicLegendFor(kb(0x39))).toEqual({
            kind: 'lines',
            lines: ['Caps', 'Lock'],
        })
        expect(classicLegendFor(kb(0x2b))).toEqual({ kind: 'tab', word: 'Tab' })
        expect(classicLegendFor(kb(0x52))).toEqual({ kind: 'icon', icon: 'up' })
        expect(classicLegendFor(kb(0x2c))).toEqual({ kind: 'blank' })
    })

    it('ignores modifier bits on the usage', () => {
        expect(classicLegendFor((0x02 << 24) | kb(0x04))).toEqual(
            classicLegendFor(kb(0x04)),
        )
    })

    it('has nothing for keys the set does not print', () => {
        expect(classicLegendFor(undefined)).toBeUndefined()
        expect(classicLegendFor(kb(0x68))).toBeUndefined() // F13
        expect(classicLegendFor((0x0c << 16) | 0x183)).toBeUndefined() // AL Consumer Control Config
    })

    it('draws media keys as flat icons and keypad numbers large', () => {
        expect(classicLegendFor((0x0c << 16) | 0xe9)).toEqual({
            kind: 'media',
            icon: 'volup',
        })
        expect(classicLegendFor((0x0c << 16) | 0xcd)).toEqual({
            kind: 'media',
            icon: 'playpause',
        })
        expect(classicLegendFor(kb(0x59))).toEqual({
            kind: 'pad',
            main: '1',
            sub: 'End',
        })
        expect(classicLegendFor(kb(0x5d))).toEqual({ kind: 'pad', main: '5' })
    })
})

describe('classicLegendForEntry', () => {
    const idOf = (qmkCode: number): string => {
        const decoded = qmkCodec.decode(qmkCode)
        if (!decoded) throw new Error(`no key for ${qmkCode}`)
        return decoded.canonicalId
    }

    it('finds the printing by catalog id', () => {
        expect(classicLegendForEntry(idOf(0x04), 0x04)).toBe(
            classicLegendFor(kb(0x04)),
        )
    })

    it('leaves chords unprinted', () => {
        expect(
            classicLegendForEntry(idOf(0x1e), (0x02 << 24) | kb(0x1e)),
        ).toBeUndefined()
    })
})

describe('classicTapLegend', () => {
    it('keeps a tap-hold clear of its hold label', () => {
        expect(classicTapLegend(classicLegendFor(kb(0x1e))!)).toEqual({
            kind: 'alpha',
            text: '1',
        })
        expect(classicTapLegend(classicLegendFor(kb(0x2b))!)).toEqual({
            kind: 'word',
            word: 'Tab',
        })
        const a = classicLegendFor(kb(0x04))!
        expect(classicTapLegend(a)).toBe(a)
    })
})

describe('greige caps', () => {
    it('match the set: 30 greige and 56 cream on the stock board', () => {
        const greige = STOCK.filter((k) =>
            isClassicGreigePosition(k.id == null ? undefined : kb(k.id)),
        )
        expect(greige).toHaveLength(30)
    })

    it('are the modifiers, F5–F8, page keys and arrows, not letters', () => {
        for (const id of [0x29, 0x3e, 0x41, 0xe0, 0xe7, 0x46, 0x4e, 0x4f]) {
            expect(isClassicGreigeUsage(kb(id))).toBe(true)
        }
        for (const id of [0x04, 0x1e, 0x2c, 0x3a, 0x3d, 0x42, 0x45, 0x38]) {
            expect(isClassicGreigeUsage(kb(id))).toBe(false)
        }
    })

    it('include a position that sends no key (Fn), but not a lone key', () => {
        expect(isClassicGreigePosition(undefined)).toBe(true)
        expect(isClassicGreigeUsage(undefined)).toBe(false)
    })
})

describe('classicWells', () => {
    it('makes one well per cluster of keys', () => {
        expect(classicWells(STOCK)).toEqual([
            { x: 0, y: 0, width: 1, height: 1 },
            { x: 2, y: 0, width: 4, height: 1 },
            { x: 6.5, y: 0, width: 4, height: 1 },
            { x: 11, y: 0, width: 4, height: 1 },
            { x: 15.25, y: 0, width: 3, height: 1 },
            { x: 0, y: 1.25, width: 15, height: 5 },
            { x: 15.25, y: 1.25, width: 3, height: 2 },
            { x: 16.25, y: 4.25, width: 1, height: 1 },
            { x: 15.25, y: 5.25, width: 3, height: 1 },
        ])
    })

    it('keeps every key inside a well', () => {
        const wells = classicWells(STOCK)
        for (const k of STOCK) {
            expect(
                wells.some(
                    (w) =>
                        k.x >= w.x &&
                        k.y >= w.y &&
                        k.x + k.width <= w.x + w.width &&
                        k.y + k.height <= w.y + w.height,
                ),
            ).toBe(true)
        }
    })
})

describe('classicLightBar', () => {
    it('sits under Delete, End and PgDn on the stock board', () => {
        const bar = classicLightBar(STOCK)!
        expect(bar.x).toBeCloseTo(15.29)
        expect(bar.y).toBeCloseTo(3.425)
        expect(bar.width).toBeCloseTo(2.9)
        expect(bar.height).toBeCloseTo(0.19)
    })

    it('is left off a layout with no hole by the arrows', () => {
        // a 60%: rows of 1u keys, no nav cluster
        const sixty = Array.from({ length: 5 }, (_, y) =>
            run(y, 0, from(0x04, 15)),
        ).flat()
        expect(classicLightBar(sixty)).toBeNull()
        expect(classicLightBar([])).toBeNull()
    })
})

describe('isClassicTklName', () => {
    it("knows the Classic TKL's names", () => {
        for (const name of [
            'NK Classic TKL',
            'Classic TKL',
            'CLASSIC-TKL',
            'NK_Classic_TKL',
        ]) {
            expect(isClassicTklName(name)).toBe(true)
        }
    })

    it('leaves other boards out', () => {
        for (const name of ['NK65 Gen2', 'NK65v2', 'Corne', 'Classic']) {
            expect(isClassicTklName(name)).toBe(false)
        }
        expect(isClassicTklName(undefined)).toBe(false)
    })
})
