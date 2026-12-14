// Pattern check: no GoF pattern (-) — rejected — the NK-M1 page's connection,
// saving and firmware logic (its js/app.js), ported as plain functions over
// the mouse store. The HID handles stay private to this module.
//
// Every change goes straight to the mouse, as on the NK-M1 page: there is no
// Save button. DPI edits wait 250 ms so dragging a slider sends one write.
import {
    BOOTLOADER,
    BUTTONS,
    DEFAULT_KEY_MATRIX,
    DEVICE,
    DEVICES,
    DONGLES,
    deviceById,
    useDevice as selectModel,
    type MouseButton,
    type MouseHidFilter,
} from './nkm1/config.js'
import { fetchLatest, flash, formatVersion } from './nkm1/firmware.js'
import type { LatestFirmware } from './nkm1/firmware.js'
import type { MockDongle, MockMouse } from './nkm1/mock.js'
import {
    NKM1,
    type DpiSettings,
    type DpiStage,
    type MacroData,
    type MouseHid,
    type MouseParams,
} from './nkm1/protocol.js'
import {
    MAIN_FILTERS,
    hasWebHid,
    isMouse,
    isReceiver,
    isUpdateMode,
} from './mouseDevices'
import useMouseStore, {
    MOUSE_IDLE,
    type MouseFlash,
    type MouseState,
} from '@/stores/mouseStore'

const get = useMouseStore.getState
const set = (patch: Partial<MouseState>): void => useMouseStore.setState(patch)
const sleep = (ms: number): Promise<void> =>
    new Promise((r) => setTimeout(r, ms))
const message = (err: unknown): string =>
    err instanceof Error ? err.message : String(err)

const productList = (): string => DEVICES.map((d) => d.product).join(' and ')

// The live session. A real HIDDevice, or the simulated mouse in the demo.
let hid: MouseHid | null = null
let dev: NKM1 | null = null
let demoMouse: MockMouse | null = null
let demoDongle: MockDongle | null = null

async function getDevices(): Promise<MouseHid[]> {
    if (get().demo) {
        const { MockMouse } = await import('./nkm1/mock.js')
        if (demoDongle) return [demoDongle]
        const out: MouseHid[] = []
        if (demoMouse?.alive) out.push(demoMouse)
        if (MockMouse.bootloader) out.push(MockMouse.bootloader)
        return out
    }
    return hasWebHid() ? navigator.hid.getDevices() : []
}

async function requestDevice(
    filters: readonly MouseHidFilter[],
): Promise<MouseHid[]> {
    if (get().demo) return getDevices()
    return navigator.hid.requestDevice({ filters: [...filters] })
}

// ---------------------------------------------------------------------------
// Saving: every change is written at once, and the status bar says so

let saveTimer: ReturnType<typeof setTimeout> | undefined

async function save(fn: () => Promise<void>): Promise<boolean> {
    clearTimeout(saveTimer)
    set({ save: { kind: 'saving' } })
    try {
        await fn()
        set({ save: { kind: 'saved' } })
        saveTimer = setTimeout(() => set({ save: { kind: 'idle' } }), 2500)
        return true
    } catch (err) {
        console.error(err)
        set({
            save: {
                kind: 'error',
                message: get().wireless
                    ? 'Couldn’t save. Move the mouse to wake it up, then try again.'
                    : 'Couldn’t save. Check the cable and reconnect.',
            },
        })
        return false
    }
}

// ---------------------------------------------------------------------------
// Connecting

/** Opens the browser's device chooser for the mouse, its receiver, or the
 *  mouse in update mode, then connects to what was picked. */
export async function connectMouse(): Promise<void> {
    set({ error: '', status: '' })
    let devices: MouseHid[]
    try {
        devices = await requestDevice([
            ...MAIN_FILTERS,
            ...DONGLES,
            ...BOOTLOADER,
        ])
    } catch (err) {
        set({
            error:
                (err as { name?: string })?.name === 'SecurityError'
                    ? 'This page isn’t allowed to use USB devices here. Open the configurator on its own site to connect a mouse. The demo works anywhere.'
                    : 'Your browser blocked the connection. Reload the page and try again.',
        })
        return
    }
    if (!devices.length) return // chooser closed
    await openMouse(devices)
}

/** Connects to the first usable device: a mouse in update mode (it can do
 *  nothing else until firmware installs, and its receiver can't reach it),
 *  then the cable (faster, and it allows firmware updates), then the
 *  receiver. */
export async function openMouse(
    devices: readonly MouseHid[],
    quiet = false,
): Promise<void> {
    const main = devices.find(isMouse)
    const dongle = devices.find(isReceiver)
    const boot = devices.find(isUpdateMode)
    set({ error: '' })
    try {
        if (boot) return await showRecovery(boot)
        if (main) return await start(main)
        if (dongle) return await start(dongle, { wireless: true, quiet })
    } catch (err) {
        console.error(err)
        set({ status: '', connecting: false })
        if (!quiet) set({ error: message(err) })
    }
}

/** Waits up to 20 s for the mouse behind a receiver to wake. */
async function waitForWirelessMouse(d: NKM1, quiet: boolean): Promise<boolean> {
    const until = Date.now() + 20000
    let asked = false
    while (Date.now() < until) {
        const st = await d.wirelessStatus().catch(() => null)
        if (st?.online) return true
        if (!asked && !quiet) {
            set({
                status: 'Receiver connected. Move or click the mouse to wake it up…',
            })
            asked = true
        }
        await sleep(800)
    }
    return false
}

async function start(
    device: MouseHid,
    { wireless = false, quiet = false } = {},
): Promise<void> {
    set({ connecting: true })
    try {
        if (!device.opened) {
            try {
                await device.open()
            } catch {
                throw new Error(
                    `The ${wireless ? 'receiver' : 'mouse'} is busy. Close the NK Driver app or any other tab using it, then connect again.`,
                )
            }
        }
        const d = new NKM1(device, { wireless })
        if (wireless && !(await waitForWirelessMouse(d, quiet))) {
            await device.close().catch(() => undefined)
            throw new Error(
                'The receiver is connected, but the mouse didn’t answer. Turn the mouse on, switch it to 2.4 GHz mode, move it to wake it up, and connect again.',
            )
        }
        set({ status: wireless ? 'Reading settings from the mouse…' : '' })
        let info
        try {
            info = await d.getInfo()
        } catch {
            await device.close().catch(() => undefined)
            throw new Error(
                wireless
                    ? 'The mouse didn’t answer through the receiver. Move it to wake it up and connect again.'
                    : 'The mouse didn’t respond. Unplug it, plug it back in, and connect again.',
            )
        }
        const model = deviceById(info.deviceId)
        if (!model) {
            await device.close().catch(() => undefined)
            throw new Error(
                `This ${wireless ? 'receiver is paired with a mouse that' : 'mouse'} isn’t one the configurator supports (it reports device ID ${info.deviceId}). It configures the ${productList()}.`,
            )
        }
        selectModel(model)
        let loaded
        try {
            loaded = await loadAll(d)
        } catch {
            await device.close().catch(() => undefined)
            throw new Error(
                wireless
                    ? 'The mouse stopped answering through the receiver. Move it to wake it up and connect again.'
                    : 'The mouse stopped answering while its settings were read. Unplug it, plug it back in, and connect again.',
            )
        }
        hid = device
        dev = d
        set({
            ...loaded,
            info,
            wireless,
            product: DEVICE.product,
            link: d.status,
            view: 'workspace',
            status: '',
            error: '',
            openButton: null,
            flash: null,
            latest: undefined,
        })
        listen()
        startBatteryWatch()
        void loadLatest()
    } finally {
        set({ connecting: false })
    }
}

/** A newly read mouse: its settings, the stage in use open for editing. */
async function loadAll(
    d: NKM1,
): Promise<
    Pick<
        MouseState,
        'params' | 'profile' | 'dpi' | 'sel' | 'split' | 'matrices'
    >
> {
    const params = await d.getAllParams()
    const profile = Math.min(params.profile, DEVICE.profiles - 1)
    const dpi = normaliseDpi(await d.getDpi(profile))
    const matrices: number[][] = []
    for (let p = 0; p < DEVICE.profiles; p++)
        matrices.push(await d.getKeyMatrix(p))
    return { params, profile, dpi, sel: dpi.current, split: [], matrices }
}

/** A profile with every stage off gets the factory stages back, and the
 *  stage in use is always one that's on. */
function normaliseDpi(d: DpiSettings): DpiSettings {
    const n = DEVICE.dpi.stages
    let { stages, current } = d
    if (!stages.slice(0, n).some((s) => s.x > 0)) {
        stages = stages.map((s, i) =>
            i < n
                ? {
                      x: DEVICE.defaultDpi[i],
                      y: DEVICE.defaultDpi[i],
                      rgb: s.rgb,
                  }
                : s,
        )
    }
    if (current >= n || stages[current].x === 0)
        current = stages.findIndex((s) => s.x > 0)
    return { current, stages }
}

/** Starts the demo: a simulated mouse on a cable, or behind its receiver. */
export async function startMouseDemo({ wireless = false } = {}): Promise<void> {
    const { MockMouse, MockDongle } = await import('./nkm1/mock.js')
    set({ demo: true, latest: undefined, error: '', status: '' })
    MockMouse.bootloader = null
    demoMouse = new MockMouse(DEVICES[0])
    demoMouse.alive = true
    demoDongle = wireless ? new MockDongle(demoMouse) : null
    try {
        await start(demoDongle ?? demoMouse, { wireless })
    } catch (err) {
        demoMouse = null
        demoDongle = null
        set({ demo: false, error: message(err) })
    }
}

/** The demo's simulated mouse, for tests. */
export const demoMouseForTests = (): MockMouse | null => demoMouse

/** Closes the mouse and returns to the start page, with a note when it
 *  went away on its own. */
export async function disconnectMouse(note = ''): Promise<void> {
    await flushDpi()
    const h = hid
    stopListening()
    clearInterval(batteryTimer)
    clearTimeout(saveTimer)
    hid = null
    dev = null
    demoMouse = null
    demoDongle = null
    permitResolver?.(null)
    if (h) await h.close().catch(() => undefined)
    useMouseStore.setState({ ...MOUSE_IDLE, error: note })
}

// The battery level through the receiver, every 30 s while the page shows.
let batteryTimer: ReturnType<typeof setInterval> | undefined
function startBatteryWatch(): void {
    clearInterval(batteryTimer)
    if (!get().wireless) return
    batteryTimer = setInterval(async () => {
        const d = dev
        if (!d || get().updating || document.visibilityState !== 'visible')
            return
        try {
            await d.wirelessStatus()
        } catch {
            // receiver gone: the disconnect listener handles it
        }
        set({ link: d.status })
    }, 30000)
}

let stopListening = (): void => undefined
function listen(): void {
    stopListening()
    if (typeof document === 'undefined') return
    const onDisconnect = (e: HIDConnectionEvent): void => {
        const s = get()
        if (s.updating || s.demo) return
        if (e.device === hid)
            void disconnectMouse(
                s.wireless
                    ? 'The receiver was unplugged. Plug it back in and connect again.'
                    : 'The mouse was unplugged. Plug it back in and connect again.',
            )
    }
    // Pick up changes made with the mouse's own buttons (DPI, profile) while
    // the page was in the background.
    const onVisible = async (): Promise<void> => {
        const d = dev
        if (document.visibilityState !== 'visible' || !d || get().updating)
            return
        try {
            const params = await d.getAllParams()
            const profile = Math.min(params.profile, DEVICE.profiles - 1)
            const dpi = normaliseDpi(await d.getDpi(profile))
            if (dev !== d) return
            const sel = get().profile === profile ? get().sel : dpi.current
            set({ params, profile, dpi, sel })
            if (get().wireless) {
                await d.wirelessStatus()
                set({ link: d.status })
            }
        } catch {
            // handled by the disconnect listener
        }
    }
    if (hasWebHid()) navigator.hid.addEventListener('disconnect', onDisconnect)
    document.addEventListener('visibilitychange', onVisible)
    stopListening = (): void => {
        if (hasWebHid())
            navigator.hid.removeEventListener('disconnect', onDisconnect)
        document.removeEventListener('visibilitychange', onVisible)
        stopListening = (): void => undefined
    }
}

// ---------------------------------------------------------------------------
// Profiles

export async function switchProfile(p: number): Promise<void> {
    const d = dev
    if (!d || p === get().profile) return
    await flushDpi()
    await save(async () => {
        await d.setProfile(p)
        const params = await d.getAllParams()
        const dpi = normaliseDpi(await d.getDpi(p))
        set({ params, profile: p, dpi, sel: dpi.current, split: [] })
    })
    set({ openButton: null })
}

// ---------------------------------------------------------------------------
// DPI

/** Snaps to the mouse's steps: 50, and 100 from 15,000 up. */
export function snapDpi(v: number): number {
    const { min, max, step, doubleStepFrom } = DEVICE.dpi
    const s = v >= doubleStepFrom ? step * 2 : step
    return Math.min(max, Math.max(min, Math.round(v / s) * s))
}
/** Slider positions 0–1000 sit on a curve, so low DPI gets finer control. */
export const posToDpi = (p: number): number =>
    snapDpi(
        DEVICE.dpi.min + (DEVICE.dpi.max - DEVICE.dpi.min) * (p / 1000) ** 2,
    )
export const dpiToPos = (v: number): number =>
    Math.round(
        Math.sqrt((v - DEVICE.dpi.min) / (DEVICE.dpi.max - DEVICE.dpi.min)) *
            1000,
    )

let dpiTimer: ReturnType<typeof setTimeout> | undefined
function writeDpi(): Promise<boolean> {
    const d = dev
    const { profile, dpi } = get()
    if (!d || !dpi) return Promise.resolve(false)
    return save(() =>
        d.setDpi(profile, dpi.current, dpi.stages.slice(0, DEVICE.dpi.stages)),
    )
}
function queueDpiWrite(): void {
    clearTimeout(dpiTimer)
    dpiTimer = setTimeout(() => {
        dpiTimer = undefined
        void writeDpi()
    }, 250)
}
/** Sends a DPI edit still waiting on its 250 ms. */
async function flushDpi(): Promise<void> {
    if (dpiTimer === undefined) return
    clearTimeout(dpiTimer)
    dpiTimer = undefined
    await writeDpi()
}

function editStage(change: (s: DpiStage) => DpiStage, current?: number): void {
    const { dpi, sel } = get()
    if (!dpi) return
    set({
        dpi: {
            current: current ?? dpi.current,
            stages: dpi.stages.map((s, i) => (i === sel ? change(s) : s)),
        },
    })
    queueDpiWrite()
}

export function selectStage(i: number): void {
    set({ sel: i })
}

/** Sets the open stage's DPI. Without separate X/Y both axes follow. */
export function setStageDpi(axis: 'x' | 'y', value: number): void {
    const { sel, split } = get()
    const v = snapDpi(value)
    editStage((s) => {
        const apart = split.includes(sel) || s.x !== s.y
        if (axis === 'y') return { ...s, y: v }
        return { ...s, x: v, y: apart ? s.y : v }
    })
}

export function setStageSplit(on: boolean): void {
    const { sel, split, dpi } = get()
    const others = split.filter((i) => i !== sel)
    set({ split: on ? [...others, sel] : others })
    const s = dpi?.stages[sel]
    if (!on && s && s.y !== s.x) editStage((t) => ({ ...t, y: t.x }))
}

/** Makes the open stage the one the mouse uses now. */
export function makeStageCurrent(): void {
    editStage((s) => s, get().sel)
}

export function toggleStage(): void {
    const { sel } = get()
    editStage((s) => {
        const v = s.x === 0 ? DEVICE.defaultDpi[sel] : 0
        return { ...s, x: v, y: v }
    })
}

export function setStageColor(rgb: number): void {
    editStage((s) => ({ ...s, rgb }))
}

export async function setPollingRate(hz: number): Promise<void> {
    const d = dev
    const { params } = get()
    if (!d || !params || hz === params.pollingRate) return
    if (await save(() => d.setPollingRate(hz))) setParams({ pollingRate: hz })
}

function setParams(patch: Partial<MouseParams>): void {
    const { params } = get()
    if (params) set({ params: { ...params, ...patch } })
}

// ---------------------------------------------------------------------------
// Sensor

export type SensorToggle = 'motionSync' | 'ripple' | 'angleSnap' | 'highFps'

export async function setLiftOff(index: number): Promise<void> {
    const d = dev
    if (!d) return
    if (await save(() => d.setLiftOff(index))) setParams({ liftOff: index })
}

export async function setSensorToggle(
    key: SensorToggle,
    on: boolean,
): Promise<void> {
    const d = dev
    if (!d) return
    const write = {
        motionSync: () => d.setMotionSync(on),
        ripple: () => d.setRipple(on),
        angleSnap: () => d.setAngleSnap(on),
        highFps: () => d.setHighFps(on),
    }[key]
    if (await save(write)) setParams({ [key]: on })
}

// ---------------------------------------------------------------------------
// Buttons

export const sameBytes = (
    a: readonly number[],
    b: readonly number[],
): boolean => a.length === b.length && a.every((v, i) => v === b[i])
export const slotBytes = (b: MouseButton, m: readonly number[]): number[] =>
    m.slice(b.slot * 4, b.slot * 4 + 4)
export const defaultBytes = (b: MouseButton): number[] =>
    DEFAULT_KEY_MATRIX.slice(b.slot * 4, b.slot * 4 + 4)
const LEFT = [1, 0, 240, 0]
const hasLeftClick = (m: readonly number[]): boolean =>
    BUTTONS.some((b) => sameBytes(slotBytes(b, m), LEFT))

/** The button's macro slot: its own if it has one, else the first free one
 *  across every profile. Throws when all 50 are in use. */
export function macroIndexFor(b: MouseButton): number {
    const { matrices, profile } = get()
    const cur = slotBytes(b, matrices[profile])
    if (cur[0] === 9) return cur[2]
    const used = new Set<number>()
    for (const m of matrices)
        for (let i = 0; i < m.length; i += 4) if (m[i] === 9) used.add(m[i + 2])
    for (let i = 0; i < 50; i++) if (!used.has(i)) return i
    throw new Error(
        'The mouse’s macro memory is full. Remove a macro from another button first.',
    )
}

/** Gives a button new bytes (and writes its macro first, if any). Refuses to
 *  take left click off the last button that has it. */
export async function assignButton(
    b: MouseButton,
    bytes: readonly number[],
    macro?: { index: number; data: readonly number[] },
): Promise<{ ok: boolean; warning?: string }> {
    const d = dev
    const { matrices, profile } = get()
    if (!d || !matrices[profile]) return { ok: false }
    const m = [...matrices[profile]]
    m.splice(b.slot * 4, 4, ...bytes)
    if (!hasLeftClick(m))
        return {
            ok: false,
            warning:
                'Keep left click on at least one button, or you won’t be able to click.',
        }
    const ok = await save(async () => {
        if (macro) await d.setMacro(macro.index, macro.data)
        await d.setKeyMatrix(profile, m)
    })
    if (ok)
        set({
            matrices: get().matrices.map((x, i) => (i === profile ? m : x)),
        })
    return { ok }
}

/** Reads a macro back from the mouse; null if it couldn't. */
export async function readMacro(index: number): Promise<MacroData | null> {
    try {
        return (await dev?.getMacro(index)) ?? null
    } catch {
        return null
    }
}

// ---------------------------------------------------------------------------
// Firmware and factory settings

/** The newest published firmware, checked once per connection. The demo
 *  makes one up so its update can be tried. */
export async function loadLatest(): Promise<LatestFirmware | null> {
    const s = get()
    if (s.latest !== undefined) return s.latest
    let latest: LatestFirmware | null = null
    try {
        latest = await fetchLatest()
    } catch {
        latest = null
    }
    if (!latest && get().demo && get().info) {
        const v = (get().info?.firmware ?? 0) + 3
        latest = {
            version: v,
            versionLabel: formatVersion(v),
            notes: 'Demo firmware: nothing is installed on real hardware.',
            async download(): Promise<Uint8Array> {
                const img = new Uint8Array(20480 + 24000)
                crypto.getRandomValues(img)
                return img
            },
        }
    }
    set({ latest })
    return latest
}

export async function readFirmwareFile(file: File): Promise<Uint8Array> {
    const buf = new Uint8Array(await file.arrayBuffer())
    if (buf.length <= 20480 || buf.length > 1024 * 1024)
        throw new Error(`This file isn’t ${DEVICE.product} firmware.`)
    return buf
}

function setFlash(
    step: string,
    fraction: number | null,
    extra: Partial<MouseFlash> = {},
): void {
    set({ flash: { step, fraction, permit: false, failed: false, ...extra } })
}

async function findDevice(
    pred: (d: MouseHid) => boolean,
    timeout: number,
): Promise<MouseHid | null> {
    const until = Date.now() + timeout
    while (Date.now() < until) {
        const d = (await getDevices()).find(pred)
        if (d) return d
        await sleep(400)
    }
    return null
}

// The mouse in update mode is a new device to the browser: when it hasn't
// been allowed before, the person picks it, which needs a click.
let permitResolver: ((d: MouseHid | null) => void) | null = null

/** The "Allow update mode" button: opens the chooser for update mode. */
export async function allowUpdateMode(): Promise<void> {
    const resolve = permitResolver
    if (!resolve) return
    try {
        resolve((await requestDevice(BOOTLOADER)).find(isUpdateMode) ?? null)
    } catch {
        resolve(null)
    }
}

async function getUpdateModeDevice(): Promise<MouseHid | null> {
    const found = await findDevice(isUpdateMode, 6000)
    if (found) return found
    setFlash(
        'Your browser needs permission to talk to the mouse in update mode. Select it in the next window.',
        null,
        { permit: true },
    )
    const picked = await new Promise<MouseHid | null>((resolve) => {
        permitResolver = resolve
    })
    permitResolver = null
    return picked
}

async function installImage(boot: MouseHid, image: Uint8Array): Promise<void> {
    if (!boot.opened) await boot.open()
    setFlash(
        'Installing firmware. Keep the mouse plugged in and this page open.',
        0,
    )
    await flash(boot, image, (f) =>
        setFlash(`Installing firmware… ${Math.round(f * 100)}%`, f),
    )
    setFlash('Installed. Restarting the mouse…', 1)
    await boot.close().catch(() => undefined)
    if (get().demo) {
        const { MockMouse } = await import('./nkm1/mock.js')
        MockMouse.bootloader = null
        if (demoMouse) demoMouse.alive = true
    }
    // The update lasts until the mouse is back: "updating" stays on while it
    // reconnects, so the recovery screen and the Device page don't offer
    // their buttons again in the meantime.
    const main = await findDevice(isMouse, 15000)
    let back = false
    if (main) {
        try {
            await start(main)
            back = true
        } catch (err) {
            console.error(err)
        }
    }
    if (!back) {
        // Installed, but the mouse didn't come back here: start over from
        // the start page rather than offering to install again.
        await disconnectMouse(
            'Firmware installed. Connect the mouse again to keep adjusting it.',
        )
        return
    }
    set({
        updating: false,
        save: {
            kind: 'saved',
            message: `Firmware ${formatVersion(get().info?.firmware)} installed`,
        },
    })
}

/** Installs firmware over the cable: the mouse restarts into update mode,
 *  takes the image, then restarts and reconnects. */
export async function installFirmware(
    getImage: () => Promise<Uint8Array>,
): Promise<void> {
    const d = dev
    const h = hid
    if (!d || !h || get().wireless) return
    set({ updating: true })
    try {
        setFlash('Getting the firmware…', null)
        const image = await getImage()
        setFlash('Switching the mouse to update mode…', null)
        await d.enterBootloader()
        await h.close().catch(() => undefined)
        if (get().demo && demoMouse) {
            demoMouse.alive = false
            demoMouse.pendingVersion = get().latest?.version
        }
        await sleep(1500)
        const boot = await getUpdateModeDevice()
        if (!boot)
            throw new Error(
                'Update mode wasn’t selected. Reconnect the mouse; it will open in update mode so you can finish.',
            )
        await installImage(boot, image)
    } catch (err) {
        console.error(err)
        set({ updating: false })
        setFlash(message(err), null, { failed: true })
    }
}

// A mouse found in update mode (an update was interrupted): it can only take
// firmware until one installs.
let recoveryBoot: MouseHid | null = null

async function showRecovery(boot: MouseHid): Promise<void> {
    selectModel(DEVICES[0])
    if (!boot.opened) await boot.open()
    recoveryBoot = boot
    hid = boot
    set({ view: 'recovery', product: DEVICE.product, flash: null, status: '' })
    void loadLatest()
}

/** Update mode: installs the latest firmware or a file. */
export async function recoverWith(
    getImage: () => Promise<Uint8Array>,
): Promise<void> {
    const boot = recoveryBoot
    if (!boot) return
    set({ updating: true })
    try {
        setFlash('Getting the firmware…', null)
        await installImage(boot, await getImage())
        recoveryBoot = null
    } catch (err) {
        console.error(err)
        set({ updating: false })
        setFlash(message(err), null, { failed: true })
    }
}

/** Puts every profile back to how the mouse shipped. */
export async function factoryReset(): Promise<void> {
    const d = dev
    if (!d) return
    if (!(await save(() => d.reset()))) return
    try {
        set({ ...(await loadAll(d)), openButton: null })
    } catch (err) {
        console.error(err)
        set({
            save: {
                kind: 'error',
                message:
                    'The mouse was reset, but its settings couldn’t be read back. Reconnect it.',
            },
        })
    }
}
