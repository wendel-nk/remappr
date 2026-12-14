import { describe, expect, it } from 'vitest'

import { CLASSIC_CASE, CLASSIC_KEYS_EXTENT } from './classicTkl/classicTkl'
import { NK65_CASE, NK65_KEYS_EXTENT } from './nk65/nk65'
import {
    capAccentFor,
    capLookFor,
    caseBezels,
    keysExtent,
    nkBoardFor,
} from './nkBoard'

const kb = (id: number): number => (0x07 << 16) | id

describe('nkBoardFor', () => {
    it('tells the NovelKeys boards apart by name', () => {
        expect(nkBoardFor('NK65 Gen2')).toBe('nk65')
        expect(nkBoardFor('NK65v2')).toBe('nk65')
        expect(nkBoardFor('NK Classic TKL')).toBe('classicTkl')
        expect(nkBoardFor('Corne')).toBe('other')
        expect(nkBoardFor(undefined)).toBe('other')
    })
})

describe('caseBezels', () => {
    it('gives each board its own case, and another keyboard none', () => {
        expect(caseBezels('nk65')).toBe(NK65_CASE)
        expect(caseBezels('classicTkl')).toBe(CLASSIC_CASE)
        expect(caseBezels('other')).toBeNull()
    })
})

describe('keysExtent', () => {
    it('knows how far each NovelKeys board reaches before its layout loads', () => {
        expect(keysExtent('nk65')).toBe(NK65_KEYS_EXTENT)
        expect(keysExtent('classicTkl')).toBe(CLASSIC_KEYS_EXTENT)
        expect(keysExtent('other')).toBeNull()
    })
})

describe('capLookFor', () => {
    it('draws a Classic TKL in its own caps under the NovelKeys style', () => {
        expect(capLookFor('nk65', 'classicTkl')).toBe('classic')
        expect(capLookFor('nk65', 'nk65')).toBe('nk65')
        expect(capLookFor('nk65', 'other')).toBe('nk65')
    })

    it('leaves the other styles as they are', () => {
        expect(capLookFor('flat', 'classicTkl')).toBe('flat')
        expect(capLookFor('glass', 'nk65')).toBe('glass')
    })
})

describe('capAccentFor', () => {
    it("colours the NK65v2's Esc and Enter", () => {
        const accent = capAccentFor('nk65')
        expect(accent(kb(0x29))).toBe(true)
        expect(accent(kb(0x28))).toBe(true)
        expect(accent(kb(0x2b))).toBe(false)
        expect(accent(undefined)).toBe(false)
    })

    it("colours the Classic TKL's greige keys, Fn among them", () => {
        const accent = capAccentFor('classicTkl')
        expect(accent(kb(0x29))).toBe(true)
        expect(accent(kb(0x2b))).toBe(true)
        expect(accent(kb(0x04))).toBe(false)
        expect(accent(undefined)).toBe(true)
    })
})
