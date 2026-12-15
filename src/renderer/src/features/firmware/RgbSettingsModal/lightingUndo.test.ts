import { beforeEach, describe, expect, it } from 'vitest'

import type { RgbEffectState } from '@firmware/service'
import { SIM_DEFAULTS } from '@/features/lighting/engine'
import useRgbEffectStore from '@/stores/rgbEffectStore'
import useLightingStore from '@/stores/lightingStore'

import {
    baselineAfterEffect,
    canUndoEffect,
    pickSim,
    sameEffect,
    sameSim,
} from './lightingUndo'

const fx = (patch: Partial<RgbEffectState> = {}): RgbEffectState => ({
    mode: 3,
    brightness: 200,
    speed: 128,
    color: { h: 170, s: 255, v: 255 },
    ...patch,
})

describe('sameEffect', () => {
    it('compares every field the keyboard shows', () => {
        expect(sameEffect(fx(), fx())).toBe(true)
        expect(sameEffect(fx(), fx({ mode: 4 }))).toBe(false)
        expect(sameEffect(fx(), fx({ brightness: 10 }))).toBe(false)
        expect(sameEffect(fx(), fx({ speed: 1 }))).toBe(false)
        expect(sameEffect(fx(), fx({ color: { h: 1, s: 255, v: 255 } }))).toBe(
            false,
        )
        expect(sameEffect(fx(), fx({ color: { h: 170, s: 1, v: 255 } }))).toBe(
            false,
        )
        expect(sameEffect(fx(), fx({ enabled: false }))).toBe(false)
    })

    it('treats a missing enable flag as on', () => {
        expect(sameEffect(fx(), fx({ enabled: true }))).toBe(true)
    })

    it('handles missing states', () => {
        expect(sameEffect(null, null)).toBe(true)
        expect(sameEffect(fx(), null)).toBe(false)
    })
})

describe('baselineAfterEffect', () => {
    it('takes the first read as the snapshot and keeps it through edits', () => {
        const first = fx()
        const b1 = baselineAfterEffect(null, first)
        expect(b1).toBe(first)
        expect(baselineAfterEffect(b1, fx({ mode: 9 }))).toBe(first)
    })

    it('clears the snapshot on disconnect', () => {
        expect(baselineAfterEffect(fx(), null)).toBeNull()
    })
})

describe('canUndoEffect', () => {
    it('is off until something differs from the snapshot', () => {
        expect(canUndoEffect(fx(), fx())).toBe(false)
        expect(canUndoEffect(fx({ mode: 1 }), fx())).toBe(true)
        expect(canUndoEffect(null, fx())).toBe(false)
        expect(canUndoEffect(fx(), null)).toBe(false)
    })
})

describe('sameSim / pickSim', () => {
    it('compares only the simulation fields', () => {
        const withExtras = { ...SIM_DEFAULTS, device: null, other: 1 }
        expect(pickSim(withExtras)).toEqual(SIM_DEFAULTS)
        expect(sameSim(SIM_DEFAULTS, { ...SIM_DEFAULTS })).toBe(true)
        expect(sameSim(SIM_DEFAULTS, { ...SIM_DEFAULTS, hue: 1 })).toBe(false)
        expect(
            sameSim(SIM_DEFAULTS, { ...SIM_DEFAULTS, underglow: false }),
        ).toBe(false)
    })
})

describe('rgbEffectStore snapshot', () => {
    beforeEach(() => {
        useRgbEffectStore.setState({ effect: null, baseline: null })
    })

    it('connect → edit → undo target is the connect read', () => {
        const s = useRgbEffectStore.getState()
        const connected = fx()
        s.setEffect(connected)
        s.setEffect(fx({ mode: 7, color: { h: 20, s: 255, v: 255 } }))
        const { effect, baseline } = useRgbEffectStore.getState()
        expect(baseline).toEqual(connected)
        expect(canUndoEffect(effect, baseline)).toBe(true)

        // Undo writes the snapshot back into the cache.
        s.setEffect(baseline)
        const after = useRgbEffectStore.getState()
        expect(after.effect).toEqual(connected)
        expect(canUndoEffect(after.effect, after.baseline)).toBe(false)
    })

    it('Save to keyboard moves the snapshot to the saved lighting', () => {
        const s = useRgbEffectStore.getState()
        s.setEffect(fx())
        const saved = fx({ mode: 2 })
        s.setEffect(saved)
        s.markSaved()
        expect(useRgbEffectStore.getState().baseline).toEqual(saved)
        s.setEffect(fx({ mode: 5 }))
        expect(useRgbEffectStore.getState().baseline).toEqual(saved)
    })

    it('disconnect clears it and the next connect takes a new one', () => {
        const s = useRgbEffectStore.getState()
        s.setEffect(fx())
        s.setEffect(null)
        expect(useRgbEffectStore.getState().baseline).toBeNull()
        const next = fx({ mode: 11 })
        s.setEffect(next)
        expect(useRgbEffectStore.getState().baseline).toEqual(next)
    })

    it('setBaseline replaces it (firmware discard)', () => {
        const s = useRgbEffectStore.getState()
        s.setEffect(fx())
        const restored = fx({ brightness: 50 })
        s.setBaseline(restored)
        expect(useRgbEffectStore.getState().baseline).toEqual(restored)
    })
})

describe('lightingStore simulation snapshot', () => {
    beforeEach(() => {
        useLightingStore.setState({ ...SIM_DEFAULTS, baseline: null })
    })

    it('captures once, undo restores it', () => {
        const s = useLightingStore.getState()
        s.captureBaseline()
        s.setLighting({ effect: 'breathe', hue: 10, underglow: false })
        s.captureBaseline() // a second mount keeps the first snapshot
        expect(useLightingStore.getState().baseline).toEqual(SIM_DEFAULTS)
        s.undo()
        expect(pickSim(useLightingStore.getState())).toEqual(SIM_DEFAULTS)
    })

    it('undo without a snapshot changes nothing', () => {
        const s = useLightingStore.getState()
        s.setLighting({ hue: 33 })
        s.undo()
        expect(useLightingStore.getState().hue).toBe(33)
    })
})
