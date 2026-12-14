// Types for firmware.js, which is copied unchanged from the NK-M1
// configurator (see README.md in this folder).
import type { MouseHid } from './protocol.js'

export declare const FlashError: {
    FILE: string
    START: string
    SEND: string
    VERIFY: string
}

/** 0x0105 → "1.05"; "Unknown" when there's no version. */
export declare function formatVersion(v: number | null | undefined): string
/** "v1.05" → 0x105, comparable with the version the mouse reports. */
export declare function parseVersion(str: unknown): number
export declare function payloadOf(image: Uint8Array): Uint8Array
export declare function buildStartReport(payload: Uint8Array): Uint8Array
export declare function buildVerifyReport(payload: Uint8Array): Uint8Array

/** Installs an image on a mouse already in update mode. */
export declare function flash(
    boot: MouseHid,
    image: Uint8Array,
    onProgress?: (fraction: number) => void,
): Promise<void>

/** The newest published firmware. */
export interface LatestFirmware {
    version: number
    versionLabel: string
    notes: string
    date?: string
    download(): Promise<Uint8Array>
}

/** Reads the firmware manifest; null when nothing is published. */
export declare function fetchLatest(): Promise<LatestFirmware | null>
