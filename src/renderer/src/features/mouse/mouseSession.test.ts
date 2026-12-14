// pattern-check: skip — session tests against the simulated NK-M1
import { afterEach, describe, expect, it } from 'vitest'

import useMouseStore from '@/stores/mouseStore'
import { BUTTONS, DEVICES } from './nkm1/config.js'
import { MACRO_MODES, macroBytes } from './nkm1/keys.js'
import { MockBootloader, MockDongle, MockMouse } from './nkm1/mock.js'
import { encodeMacro } from './nkm1/protocol.js'
import {
    assignButton,
    demoMouseForTests,
    disconnectMouse,
    dpiToPos,
    factoryReset,
    installFirmware,
    loadLatest,
    macroIndexFor,
    makeStageCurrent,
    openMouse,
    posToDpi,
    readMacro,
    selectStage,
    setLiftOff,
    setPollingRate,
    setSensorToggle,
    setStageColor,
    setStageDpi,
    setStageSplit,
    snapDpi,
    startMouseDemo,
    switchProfile,
    toggleStage,
} from './mouseSession'

const wait = (ms: number): Promise<void> =>
    new Promise((r) => setTimeout(r, ms))
const state = useMouseStore.getState
const button = (id: string): (typeof BUTTONS)[number] => {
    const b = BUTTONS.find((x) => x.id === id)
    if (!b) throw new Error(id)
    return b
}

afterEach(async () => {
    await disconnectMouse()
})

describe('DPI steps', () => {
    it('snaps to 50 below 15,000 and 100 from there, within 50–30,000', () => {
        expect(snapDpi(1234)).toBe(1250)
        expect(snapDpi(15040)).toBe(15000)
        expect(snapDpi(15070)).toBe(15100)
        expect(snapDpi(10)).toBe(50)
        expect(snapDpi(99999)).toBe(30000)
    })

    it('puts the slider on a curve that round-trips', () => {
        expect(posToDpi(0)).toBe(50)
        expect(posToDpi(1000)).toBe(30000)
        for (const v of [400, 800, 1600, 3200, 16000])
            expect(Math.abs(posToDpi(dpiToPos(v)) - v)).toBeLessThanOrEqual(100)
    })
})

describe('the demo mouse', () => {
    it('connects and reads every profile', async () => {
        await startMouseDemo()
        const s = state()
        expect(s.view).toBe('workspace')
        expect(s.demo).toBe(true)
        expect(s.product).toBe('NK-M1')
        expect(s.matrices).toHaveLength(8)
        expect(s.dpi?.current).toBe(1)
        expect(s.sel).toBe(1)
        expect(s.dpi?.stages[1].x).toBe(1600)
        expect(s.params?.pollingRate).toBe(1000)
    })

    it('writes a DPI change after a pause, both axes together', async () => {
        await startMouseDemo()
        selectStage(2)
        setStageDpi('x', 1234)
        expect(state().dpi?.stages[2]).toMatchObject({ x: 1250, y: 1250 })
        await wait(500)
        const mouse = demoMouseForTests()
        expect(
            mouse && (mouse as unknown as MockState).profiles[0].stages[2],
        ).toMatchObject({ x: 1250, y: 1250 })
        expect(state().save.kind).toBe('saved')
    })

    it('keeps vertical DPI apart once split, and joins it again', async () => {
        await startMouseDemo()
        selectStage(0)
        setStageSplit(true)
        setStageDpi('y', 400)
        setStageDpi('x', 900)
        expect(state().dpi?.stages[0]).toMatchObject({ x: 900, y: 400 })
        setStageSplit(false)
        expect(state().dpi?.stages[0]).toMatchObject({ x: 900, y: 900 })
    })

    it('switches stages on and off, colours them and picks the one in use', async () => {
        await startMouseDemo()
        selectStage(5)
        toggleStage()
        expect(state().dpi?.stages[5].x).toBe(0)
        toggleStage()
        expect(state().dpi?.stages[5].x).toBe(16000)
        setStageColor(0x00ff00)
        makeStageCurrent()
        expect(state().dpi?.current).toBe(5)
        await wait(500)
        const p = (demoMouseForTests() as unknown as MockState).profiles[0]
        expect(p.current).toBe(5)
        expect(p.stages[5].rgb).toBe(0x00ff00)
    })

    it('saves polling rate and sensor options', async () => {
        await startMouseDemo()
        await setPollingRate(8000)
        await setLiftOff(2)
        await setSensorToggle('highFps', true)
        await setSensorToggle('ripple', false)
        const s = state()
        expect(s.params).toMatchObject({
            pollingRate: 8000,
            liftOff: 2,
            highFps: true,
            ripple: false,
        })
        const mouse = demoMouseForTests()
        expect(mouse).toMatchObject({
            liftOff: 2,
            highFps: true,
            ripple: false,
        })
    })

    it('switches profiles on the mouse', async () => {
        await startMouseDemo()
        await switchProfile(3)
        expect(state().profile).toBe(3)
        expect(demoMouseForTests()?.profile).toBe(3)
    })

    it('won’t take left click off its last button', async () => {
        await startMouseDemo()
        const left = button('left')
        const right = button('right')
        const off = await assignButton(left, [0, 0, 0, 0])
        expect(off.ok).toBe(false)
        expect(off.warning).toMatch(/left click/i)
        expect(await assignButton(right, [1, 0, 240, 0])).toEqual({ ok: true })
        expect(await assignButton(left, [0, 0, 0, 0])).toEqual({ ok: true })
        expect(state().matrices[0].slice(0, 8)).toEqual([
            0, 0, 0, 0, 1, 0, 240, 0,
        ])
    })

    it('saves a macro and reads it back', async () => {
        await startMouseDemo()
        const back = button('back')
        const events = [
            { code: 4, down: true, delay: 20 },
            { code: 4, down: false, delay: 300 },
        ]
        const index = macroIndexFor(back)
        expect(index).toBe(0)
        const mode = MACRO_MODES[0].id
        const result = await assignButton(back, macroBytes(mode, index), {
            index,
            data: encodeMacro(events, 2),
        })
        expect(result.ok).toBe(true)
        expect(macroIndexFor(back)).toBe(0)
        expect(macroIndexFor(button('forward'))).toBe(1)
        const read = await readMacro(index)
        expect(read?.repeatCount).toBe(2)
        expect(read?.events).toEqual(events)
    })

    it('restores factory settings', async () => {
        await startMouseDemo()
        await setPollingRate(250)
        await assignButton(button('middle'), [3, 0, 205, 0])
        await factoryReset()
        expect(state().params?.pollingRate).toBe(1000)
        expect(state().matrices[0].slice(8, 12)).toEqual([1, 0, 242, 0])
    })

    it('reads the battery through the receiver', async () => {
        await startMouseDemo({ wireless: true })
        const s = state()
        expect(s.wireless).toBe(true)
        expect(s.link?.battery).toBe(82)
        await setPollingRate(500)
        expect(state().params?.pollingRate).toBe(500)
    })

    it('installs firmware and reconnects', async () => {
        await startMouseDemo()
        const before = state().info?.firmware ?? 0
        const latest = await loadLatest()
        expect(latest?.version).toBe(before + 3)
        // The update lasts until the mouse is back, so no buttons come back
        // while it reconnects.
        let firmwareWhenDone: number | undefined
        const stop = useMouseStore.subscribe((now, prev) => {
            if (prev.updating && !now.updating)
                firmwareWhenDone = now.info?.firmware
        })
        await installFirmware(() => latest!.download())
        stop()
        expect(firmwareWhenDone).toBe(before + 3)
        const s = state()
        expect(s.view).toBe('workspace')
        expect(s.updating).toBe(false)
        expect(s.info?.firmware).toBe(before + 3)
        expect(s.save).toEqual({
            kind: 'saved',
            message: 'Firmware 1.05 installed',
        })
    }, 30000)

    it('goes back to the start page on disconnect', async () => {
        await startMouseDemo()
        await disconnectMouse('Bye')
        expect(state()).toMatchObject({
            view: 'none',
            demo: false,
            error: 'Bye',
        })
    })
})

describe('connecting', () => {
    it('opens a mouse in update mode before its receiver', async () => {
        const mouse = new MockMouse(DEVICES[0])
        await openMouse([new MockDongle(mouse), new MockBootloader(mouse)])
        expect(state().view).toBe('recovery')
    })
})

interface MockState {
    profiles: {
        current: number
        stages: { x: number; y: number; rgb: number }[]
    }[]
}
