import { describe, expect, it } from 'vitest'

import {
    RGBLIGHT_EFFECTS,
    RGB_MATRIX_EFFECTS,
    ZMK_UNDERGLOW_EFFECTS,
} from '@firmware/lighting'
import { LIGHTING_EFFECTS } from '@/features/lighting/engine'
import { effectLabel, effectOrder, effectSwatch } from './effectSwatch'

const firstNames = (effects: readonly string[], n = 8): string[] =>
    effectOrder(effects)
        .slice(0, n)
        .map((i) => effects[i])

describe('effectOrder', () => {
    it('lists the featured QMK RGB Matrix effects first, in order', () => {
        expect(firstNames(RGB_MATRIX_EFFECTS)).toEqual([
            'None',
            'Solid Color',
            'Breathing',
            'Gradient Left Right',
            'Gradient Up Down',
            'Cycle All',
            'Rainbow Moving Chevron',
            'Cycle Pinwheel',
        ])
    })

    it('keeps every effect exactly once', () => {
        for (const effects of [
            RGB_MATRIX_EFFECTS,
            RGBLIGHT_EFFECTS,
            ZMK_UNDERGLOW_EFFECTS,
            LIGHTING_EFFECTS,
        ]) {
            const order = effectOrder(effects)
            expect([...order].sort((a, b) => a - b)).toEqual(
                effects.map((_, i) => i),
            )
        }
    })

    it('finds the same effects under RGBLIGHT and ZMK names', () => {
        expect(firstNames(RGBLIGHT_EFFECTS, 5)).toEqual([
            'Static Light',
            'Breathing',
            'Static Gradient',
            'Rainbow Mood',
            'Rainbow Swirl',
        ])
        expect(firstNames(ZMK_UNDERGLOW_EFFECTS, 4)).toEqual([
            'Solid',
            'Breathe',
            'Spectrum',
            'Swirl',
        ])
    })

    it('leaves the rest in the firmware order', () => {
        const order = effectOrder(['Knight', 'Solid', 'Snake'])
        expect(order).toEqual([1, 0, 2])
    })
})

describe('effectLabel', () => {
    it('uses sentence case and spells out directions', () => {
        expect(effectLabel('Solid Color')).toBe('Solid color')
        expect(effectLabel('Gradient Left Right')).toBe(
            'Gradient left to right',
        )
        expect(effectLabel('Cycle Up Down')).toBe('Cycle top to bottom')
        expect(effectLabel('Cycle Out In Dual')).toBe('Cycle outside in dual')
        expect(effectLabel('breathe')).toBe('Breathe')
    })
})

describe('effectSwatch', () => {
    it('draws ZMK’s Spectrum as the full colour cycle, like Cycle all', () => {
        const spectrum = effectSwatch('Spectrum', 281, 100)
        expect(spectrum).toBe(effectSwatch('Cycle all', 281, 100))
        expect(spectrum).toContain('#FFBE00')
    })
})
