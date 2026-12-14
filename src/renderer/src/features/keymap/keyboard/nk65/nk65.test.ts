import { describe, expect, it } from 'vitest'

import { qmkCodec } from '@firmware/clients/qmk/codec'
import {
    isNk65Name,
    nk65LegendFor,
    nk65LegendForEntry,
    nk65TapLegend,
} from './nk65'

const idOf = (qmkCode: number): string => {
    const decoded = qmkCodec.decode(qmkCode)
    if (!decoded) throw new Error(`no key for ${qmkCode}`)
    return decoded.canonicalId
}

describe('nk65LegendForEntry', () => {
    it('finds the printing by catalog id, whatever the firmware calls the key', () => {
        const a = idOf(0x04)
        expect(nk65LegendForEntry(a, 0x04)).toBeDefined()
        // the same printing the board finds from the HID usage
        expect(nk65LegendForEntry(a, 0x04)).toBe(
            nk65LegendFor((0x07 << 16) | 0x04),
        )
        expect(nk65LegendForEntry(a, (0x07 << 16) | 0x04)).toBe(
            nk65LegendFor((0x07 << 16) | 0x04),
        )
    })

    it('leaves chords unprinted, so "!" never looks like "1"', () => {
        expect(nk65LegendForEntry('key.shifted.exclaim', 0x021e)).toBe(
            undefined,
        )
        // ZMK-style value: modifier flags in the top byte
        const one = idOf(0x1e)
        expect(nk65LegendForEntry(one, 0x1e)).toBeDefined()
        expect(
            nk65LegendForEntry(one, (0x02 << 24) | (0x07 << 16) | 0x1e),
        ).toBe(undefined)
    })

    it('knows the blank Space bar and nothing for unknown keys', () => {
        expect(nk65LegendForEntry(idOf(0x2c), 0x2c)?.kind).toBe('blank')
        expect(nk65LegendForEntry('no.such.key', 0)).toBe(undefined)
        expect(nk65LegendForEntry(undefined, 0x04)).toBe(undefined)
    })
})

describe('media and keypad legends', () => {
    const consumer = (id: number): number => (0x0c << 16) | id
    const kb = (id: number): number => (0x07 << 16) | id

    it('draws every playback key as a flat icon, never an emoji label', () => {
        const icons = {
            0xcd: 'playpause',
            0xb5: 'next',
            0xb6: 'prev',
            0xb7: 'stop',
            0xe2: 'mute',
            0xe9: 'volup',
            0xea: 'voldn',
            0x6f: 'brup',
            0x70: 'brdn',
        }
        for (const [id, icon] of Object.entries(icons))
            expect(nk65LegendFor(consumer(Number(id)))).toEqual({
                kind: 'icon',
                icon,
            })
        // the picker's Play / pause entry finds it through its catalog id
        expect(
            nk65LegendForEntry('media.transport.play_pause', undefined),
        ).toEqual({ kind: 'icon', icon: 'playpause' })
    })

    it('sets keypad numbers like the 5, the second function apart', () => {
        expect(nk65LegendFor(kb(0x5d))).toEqual({ kind: 'pad', main: '5' })
        expect(nk65LegendFor(kb(0x59))).toEqual({
            kind: 'pad',
            main: '1',
            sub: 'End',
        })
        expect(nk65LegendFor(kb(0x60))).toEqual({
            kind: 'pad',
            main: '8',
            arrow: 'up',
        })
        expect(nk65LegendFor(kb(0x58))).toEqual({
            kind: 'row',
            icon: 'enter',
            word: 'Enter',
        })
        // a tap-hold's tap keeps only the number
        expect(nk65TapLegend({ kind: 'pad', main: '7', sub: 'Home' })).toEqual({
            kind: 'alpha',
            text: '7',
        })
    })
})

describe('isNk65Name', () => {
    it('knows the NK65s by the names their firmware reports', () => {
        // VIA's product names, ZMK's keyboard name, the demo's.
        for (const name of [
            'NK65',
            'NK65B',
            'NK65 Gen2',
            'NK65v2',
            'nk65_gen2',
        ])
            expect(isNk65Name(name)).toBe(true)
    })
    it('leaves the other NovelKeys boards, and no name, out of the case', () => {
        for (const name of [
            'NK Classic TKL',
            'nk_classic_tkl',
            'NK87',
            'NK1',
            '',
        ])
            expect(isNk65Name(name)).toBe(false)
        expect(isNk65Name(undefined)).toBe(false)
    })
})
