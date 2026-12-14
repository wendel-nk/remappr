// Pattern check: no GoF pattern (-) — rejected — the connected mouse's
// settings as session state: one store the mouse screens read and
// features/mouse/mouseSession.ts writes. Session-only, never persisted.
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

import type { LatestFirmware } from '@/features/mouse/nkm1/firmware.js'
import type {
    DongleStatus,
    DpiSettings,
    MouseInfo,
    MouseParams,
} from '@/features/mouse/nkm1/protocol.js'

/** The mouse screens, in tab order. */
export type MouseSection = 'dpi' | 'buttons' | 'sensor' | 'device'

/** Where the last change stands, for the status bar. */
export type MouseSaveState =
    | { kind: 'idle' }
    | { kind: 'saving' }
    | { kind: 'saved'; message?: string }
    | { kind: 'error'; message: string }

/** A firmware install in progress (or the reason it stopped). */
export interface MouseFlash {
    step: string
    /** 0–1 while sending; null when there's no bar to show. */
    fraction: number | null
    /** The browser needs the person to pick the mouse in update mode. */
    permit: boolean
    failed: boolean
}

export interface MouseState {
    /** What the app shows: the start page, the mouse's settings, or the
     *  update-mode screen for a mouse stuck mid-update. */
    view: 'none' | 'workspace' | 'recovery'
    demo: boolean
    wireless: boolean
    product: string
    info: MouseInfo | null
    /** The receiver's last word on the mouse (wireless only). */
    link: DongleStatus | null
    params: MouseParams | null
    profile: number
    dpi: DpiSettings | null
    /** The DPI stage open for editing. */
    sel: number
    /** Stages set to separate horizontal and vertical DPI, even while equal. */
    split: number[]
    /** Each profile's key matrix (16 inputs × 4 bytes). */
    matrices: number[][]
    save: MouseSaveState
    section: MouseSection
    /** The button whose editor is open on the Buttons page. */
    openButton: string | null
    /** The newest published firmware; undefined until checked. */
    latest: LatestFirmware | null | undefined
    flash: MouseFlash | null
    updating: boolean
    /** Start page: a connection in progress, what it's waiting for, and why
     *  the last one failed. */
    connecting: boolean
    status: string
    error: string
}

export const MOUSE_IDLE: MouseState = {
    view: 'none',
    demo: false,
    wireless: false,
    product: 'NK-M1',
    info: null,
    link: null,
    params: null,
    profile: 0,
    dpi: null,
    sel: 0,
    split: [],
    matrices: [],
    save: { kind: 'idle' },
    section: 'dpi',
    openButton: null,
    latest: undefined,
    flash: null,
    updating: false,
    connecting: false,
    status: '',
    error: '',
}

const useMouseStore = create<MouseState>()(
    devtools(() => ({ ...MOUSE_IDLE }), { name: 'mouse' }),
)

export default useMouseStore
