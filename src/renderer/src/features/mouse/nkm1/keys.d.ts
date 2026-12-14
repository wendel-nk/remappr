// Types for keys.js, which is copied unchanged from the NK-M1 configurator
// (see README.md in this folder).

export declare const hidFromEvent: (e: { code: string }) => number | undefined
export declare const keyLabel: (hid: number) => string
export declare const isModifier: (hid: number) => boolean

/** Macro codes 240–244 (the mouse's own buttons) → their names. */
export declare const MOUSE_BUTTON_LABEL: Readonly<Record<number, string>>

/** A fixed action; `bytes` is its 4-byte key-matrix entry. */
export interface MouseAction {
    id: string
    label: string
    bytes: readonly number[]
}

export interface MouseActionGroup {
    name: string
    actions: readonly MouseAction[]
}

export declare const ACTION_GROUPS: readonly MouseActionGroup[]

/** How a macro plays: 0 a set number of times, 2 while held, 1 toggled. */
export interface MacroMode {
    id: number
    label: string
}

export declare const MACRO_MODES: readonly MacroMode[]

/** A keyboard shortcut (up to 3 HID usages) → 4 key-matrix bytes. */
export declare function shortcutBytes(keys: Iterable<number>): number[]
export declare const macroBytes: (mode: number, index: number) => number[]

export type ButtonAssignment =
    | { kind: 'disabled'; label: string }
    | { kind: 'action'; id: string; label: string }
    | { kind: 'macro'; index: number; mode: number; label: string }
    | { kind: 'keys'; keys: number[]; label: string }
    | { kind: 'other'; label: string }

/** 4 key-matrix bytes → what the button does. */
export declare function describe(bytes: readonly number[]): ButtonAssignment
