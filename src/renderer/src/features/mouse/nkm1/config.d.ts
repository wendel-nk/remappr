// Types for config.js, which is copied unchanged from the NK-M1 configurator
// (see README.md in this folder).

/** One remappable input. `slot` is its 4-byte entry in the key matrix; x and
 *  y place it on the 310 × 466 illustration. */
export interface MouseButton {
    id: string
    name: string
    slot: number
    x: number
    y: number
}

/** A WebHID filter that names one interface exactly. */
export interface MouseHidFilter {
    vendorId: number
    productId: number
    usagePage: number
    usage: number
}

export interface MouseFirmwareSpec {
    manifestUrl: string
    headerBytes: number
    chunkDelayMs: number
}

/** A mouse model the configurator supports. */
export interface MouseModel {
    id: string
    product: string
    vendorId: number
    productId: number
    usagePage: number
    usage: number
    receivers: readonly unknown[]
    deviceIds: readonly number[]
    sensor: string
    profiles: number
    dpi: {
        stages: number
        min: number
        max: number
        step: number
        doubleStepFrom: number
    }
    defaultDpi: readonly number[]
    defaultDpiIndex: number
    pollingRates: readonly number[]
    liftOff?: readonly string[]
    buttons: readonly MouseButton[]
    defaultKeyMatrix: readonly number[]
    art: { logo: boolean }
    firmware: MouseFirmwareSpec | null
}

export declare const BRAND: { name: string; supportUrl: string }
export declare const DEVICES: readonly MouseModel[]

// Live bindings: useDevice() switches them once the mouse is identified.
export declare let DEVICE: MouseModel
export declare let BUTTONS: readonly MouseButton[]
export declare let DEFAULT_KEY_MATRIX: readonly number[]
export declare let FIRMWARE: MouseFirmwareSpec | null

export declare function useDevice(d: MouseModel): void
export declare const deviceById: (deviceId: number) => MouseModel | undefined

export declare const DONGLE_IDS: readonly (readonly [number, number])[]
export declare const DONGLES: readonly MouseHidFilter[]
export declare const BOOTLOADER: readonly MouseHidFilter[]
