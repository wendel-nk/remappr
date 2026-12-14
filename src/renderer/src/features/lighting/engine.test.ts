import { describe, expect, it } from 'vitest'

import { ledColor, lightingFromDevice } from './engine'

describe('lightingFromDevice', () => {
    it('honors a firmware-provided master off state', () => {
        const lighting = lightingFromDevice(
            {
                enabled: false,
                mode: 0,
                brightness: 255,
                speed: 128,
                color: { h: 128, s: 255, v: 255 },
            },
            'Solid',
            {
                kind: 'zmk_underglow',
                effects: ['Solid'],
                hasColor: true,
                hasSpeed: true,
            },
        )

        expect(lighting.enabled).toBe(false)
    })
})

describe('ledColor', () => {
    it('gives the keyboard colour for a hue and saturation', () => {
        expect(ledColor(0, 1)).toBe('rgb(255 0 0)')
        expect(ledColor(45, 1)).toBe('rgb(255 191 0)') // NovelKeys yellow
        expect(ledColor(198, 1)).toBe('rgb(0 179 255)') // NovelKeys blue
        expect(ledColor(120, 0)).toBe('rgb(255 255 255)') // white
        expect(ledColor(-120, 1)).toBe(ledColor(240, 1))
    })
})
