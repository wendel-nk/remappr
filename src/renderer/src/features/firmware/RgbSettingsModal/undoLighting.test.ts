import { describe, expect, it, vi } from 'vitest'

import type { RgbApi, RgbEffectState } from '@firmware/service'

import { PreviewWriteQueue } from './previewWriteQueue'
import { undoLighting } from './undoLighting'

const fx = (mode: number): RgbEffectState => ({
    mode,
    brightness: 200,
    speed: 128,
    color: { h: 170, s: 255, v: 255 },
})

/** A mock keyboard RGB facade that remembers what was written. */
interface MockRgb {
    rgb: RgbApi
    setEffect: ReturnType<typeof vi.fn>
    getEffect: ReturnType<typeof vi.fn>
    device: () => RgbEffectState
}

function mockRgb(opts: {
    failWrites?: boolean
    onDevice?: RgbEffectState
}): MockRgb {
    let onDevice = opts.onDevice ?? fx(0)
    const setEffect = vi.fn(async (next: RgbEffectState) => {
        if (opts.failWrites) throw new Error('HID write failed')
        onDevice = next
    })
    const getEffect = vi.fn(async () => onDevice)
    const rgb = { setEffect, getEffect } as unknown as RgbApi
    return { rgb, setEffect, getEffect, device: () => onDevice }
}

const queueFor = (rgb: RgbApi): PreviewWriteQueue<RgbEffectState> =>
    new PreviewWriteQueue<RgbEffectState>(
        (next) => rgb.setEffect!(next),
        90,
        () => undefined,
    )

describe('undoLighting (DeviceRgbControls Undo changes)', () => {
    it('writes the snapshot to the keyboard and drops a pending preview', async () => {
        const m = mockRgb({ onDevice: fx(5) })
        const queue = queueFor(m.rgb)
        const setCached = vi.fn()
        // An edit still waiting on the debounce: it must never be sent.
        queue.schedule(fx(9))

        await undoLighting({
            queue,
            target: fx(1),
            previous: fx(9),
            setCached,
            read: () => m.rgb.getEffect!(),
        })

        expect(m.setEffect).toHaveBeenCalledTimes(1)
        expect(m.setEffect).toHaveBeenCalledWith(fx(1))
        expect(m.device()).toEqual(fx(1))
        expect(setCached).toHaveBeenLastCalledWith(fx(1))
        // Nothing left in the queue afterwards.
        await new Promise((r) => setTimeout(r, 120))
        expect(m.setEffect).toHaveBeenCalledTimes(1)
    })

    it('waits for a write already in flight, so the snapshot lands last', async () => {
        const order: number[] = []
        let release!: () => void
        const gate = new Promise<void>((r) => (release = r))
        const write = vi.fn(async (next: RgbEffectState) => {
            if (next.mode === 9) await gate
            order.push(next.mode)
        })
        const queue = new PreviewWriteQueue<RgbEffectState>(write, 90, () => {})
        queue.schedule(fx(9))
        const inFlight = queue.flush()
        const undo = undoLighting({
            queue,
            target: fx(1),
            previous: fx(9),
            setCached: () => {},
        })
        release()
        await Promise.all([inFlight, undo])
        expect(order).toEqual([9, 1])
    })

    it('a Save flush during Undo waits for the Undo write', async () => {
        const m = mockRgb({ onDevice: fx(5) })
        const queue = queueFor(m.rgb)
        const undo = undoLighting({
            queue,
            target: fx(1),
            previous: fx(5),
            setCached: () => {},
        })
        await queue.flush() // what RgbSheet's Save does first
        expect(m.device()).toEqual(fx(1))
        await undo
    })

    it('on a failed write shows what the keyboard really has and rethrows', async () => {
        const m = mockRgb({ failWrites: true, onDevice: fx(7) })
        const queue = queueFor(m.rgb)
        const setCached = vi.fn()

        await expect(
            undoLighting({
                queue,
                target: fx(1),
                previous: fx(9),
                setCached,
                read: () => m.rgb.getEffect!(),
            }),
        ).rejects.toThrow('HID write failed')

        expect(m.getEffect).toHaveBeenCalled()
        expect(setCached).toHaveBeenLastCalledWith(fx(7))
    })

    it('falls back to the state before Undo when the re-read fails too', async () => {
        const m = mockRgb({ failWrites: true })
        const queue = queueFor(m.rgb)
        const setCached = vi.fn()

        await expect(
            undoLighting({
                queue,
                target: fx(1),
                previous: fx(9),
                setCached,
                read: async () => {
                    throw new Error('read failed')
                },
            }),
        ).rejects.toThrow('HID write failed')

        expect(setCached).toHaveBeenLastCalledWith(fx(9))
    })
})
