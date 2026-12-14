// Types for mock.js, which is copied unchanged from the NK-M1 configurator
// (see README.md in this folder).
import type { MouseModel } from './config.js'

declare class MockHID extends EventTarget {
    constructor(
        name: string,
        collections: { usagePage: number; usage: number }[],
        vendorId: number,
    )
    productName: string
    vendorId: number
    productId: number
    collections: { usagePage: number; usage: number }[]
    opened: boolean
    reply: Uint8Array
    readonly mock: true
    open(): Promise<void>
    close(): Promise<void>
    forget(): Promise<void>
    sendFeatureReport(reportId: number, data: BufferSource): Promise<void>
    receiveFeatureReport(reportId?: number): Promise<DataView>
}

/** A simulated mouse that answers like the real firmware. */
export declare class MockMouse extends MockHID {
    constructor(dev?: MouseModel)
    /** The simulated mouse in update mode, once it has rebooted into it. */
    static bootloader: MockBootloader | null | undefined
    dev: MouseModel
    firmware: number
    /** Command bytes received, for tests. */
    log: number[][]
    profile: number
    liftOff: number
    angleSnap: boolean
    ripple: boolean
    motionSync: boolean
    highFps: boolean
    /** Set by the app: false while the simulated mouse is "rebooting". */
    alive?: boolean
    /** Set by the app: the version a simulated update installs. */
    pendingVersion?: number
    resetState(): void
}

export declare class MockBootloader extends MockHID {
    constructor(mouse: MockMouse)
    mouse: MockMouse
}

/** A simulated 2.4 GHz receiver paired with a MockMouse. */
export declare class MockDongle extends MockHID {
    constructor(mouse: MockMouse)
    mouse: MockMouse
    awake: boolean
    battery: number
    pending: boolean
    routed: boolean
    log: number[]
}
