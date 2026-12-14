// Types for protocol.js, which is copied unchanged from the NK-M1 configurator
// (see README.md in this folder).

/** The parts of a WebHID device the mouse code uses. A real HIDDevice and the
 *  simulated ones in mock.js both fit. */
export interface MouseHid {
    readonly opened: boolean
    readonly vendorId: number
    readonly productId: number
    readonly productName: string
    readonly collections: readonly { usagePage?: number; usage?: number }[]
    open(): Promise<void>
    close(): Promise<void>
    sendFeatureReport(reportId: number, data: BufferSource): Promise<void>
    receiveFeatureReport(reportId: number): Promise<DataView>
}

export declare const CMD: Readonly<Record<string, number>>

export declare const encodeRate: (hz: number) => number | undefined
export declare const decodeRate: (b: number) => number | undefined
export declare function encodeReport(
    bytes: ArrayLike<number>,
    checksum?: boolean,
): Uint8Array

export declare const WirelessError: { ASLEEP: string }

/** The receiver's view of the mouse behind it. */
export interface DongleStatus {
    paired: boolean
    canRead: boolean
    canSend: boolean
    online: boolean
    battery: number
    rfBoot: boolean
}

export declare function parseDongleStatus(r: Uint8Array): DongleStatus

export interface MouseInfo {
    /** -1 when the mouse didn't say. */
    deviceId: number
    firmware: number
}

export interface MouseParams {
    profile: number
    debounce: number
    scrollUpTime: number
    sleep24: number
    sleepBt: number
    pollingRate: number
    liftOff: number
    angleSnap: boolean
    ripple: boolean
    motionSync: boolean
    pollingRates: number[]
    highFps: boolean
}

/** One DPI stage. x = 0 means the stage is off; rgb is its light colour. */
export interface DpiStage {
    x: number
    y: number
    rgb: number
}

export interface DpiSettings {
    current: number
    stages: DpiStage[]
}

export interface MacroEvent {
    code: number
    down: boolean
    delay: number
    move?: boolean
}

export interface MacroData {
    repeatCount: number
    events: MacroEvent[]
}

export interface LightSettings {
    on: boolean
    mode: number
    speed: number
    brightness: number
    option: number
    colorful: boolean
    rgb: number
}

export interface LightReading extends LightSettings {
    answered: boolean
    raw: number[]
}

export interface QueryOptions {
    checksum?: boolean
    delay?: number
    readDelay?: number
}

export interface WriteOptions {
    checksum?: boolean
    delay?: number
    settle?: number
}

export declare class NKM1 {
    constructor(hid: MouseHid, opts?: { wireless?: boolean })
    hid: MouseHid
    wireless: boolean
    routed: boolean
    /** The last receiver status read (wireless only). */
    status: DongleStatus | null

    wirelessStatus(): Promise<DongleStatus>
    query(bytes: ArrayLike<number>, opts?: QueryOptions): Promise<Uint8Array>
    write(bytes: ArrayLike<number>, opts?: WriteOptions): Promise<void>

    getInfo(): Promise<MouseInfo>
    getAllParams(): Promise<MouseParams>
    setProfile(p: number): Promise<void>
    setPollingRate(hz: number): Promise<void>
    setLiftOff(index: number): Promise<void>
    setAngleSnap(on: boolean): Promise<void>
    setRipple(on: boolean): Promise<void>
    setMotionSync(on: boolean): Promise<void>
    setHighFps(on: boolean): Promise<void>
    setDebounce(ms: number): Promise<void>

    getLight(): Promise<LightReading>
    setLight(l: Partial<LightSettings>): Promise<void>

    getDpi(profile: number): Promise<DpiSettings>
    static buildDpiReport(
        profile: number,
        current: number,
        stages: readonly DpiStage[],
    ): Uint8Array
    setDpi(
        profile: number,
        current: number,
        stages: readonly DpiStage[],
    ): Promise<void>

    getKeyMatrix(profile: number): Promise<number[]>
    static buildKeyMatrixReports(
        profile: number,
        matrix: readonly number[],
    ): number[][]
    setKeyMatrix(profile: number, matrix: readonly number[]): Promise<void>

    static buildMacroReports(index: number, data: readonly number[]): number[][]
    setMacro(index: number, data: readonly number[]): Promise<void>
    getMacro(index: number): Promise<MacroData>

    reset(): Promise<void>
    enterBootloader(): Promise<void>
}

export declare const MACRO_MOUSE: {
    left: number
    right: number
    middle: number
    back: number
    forward: number
}
export declare const MACRO_BYTES: number

/** Throws when the macro is too long for the mouse's memory. */
export declare function encodeMacro(
    events: readonly MacroEvent[],
    repeatCount?: number,
): number[]
export declare function macroSize(events: readonly MacroEvent[]): number
export declare function decodeMacro(bytes: ArrayLike<number>): MacroData
