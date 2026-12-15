// pattern-check: skip — pure helpers for the lighting "Undo changes" snapshot
//
// "Undo changes" puts the lighting back to a snapshot: what was read from the
// keyboard when it connected (or the panel first loaded), moved forward each
// time the user presses Save to keyboard. The snapshot belongs to one
// connection: connectionStore clears it whenever the service changes
// (disconnect, reconnect, another keyboard, a dongle node view). These helpers
// decide when the snapshot is taken and whether anything differs from it; the
// bindings (DeviceRgbControls, SimulationPanel) write the snapshot back.
import type { RgbEffectState } from '@firmware/service'
import type { SimLighting } from '@/features/lighting/engine'

/** True when two keyboard lighting states look the same on the keyboard. */
export function sameEffect(
    a: RgbEffectState | null | undefined,
    b: RgbEffectState | null | undefined,
): boolean {
    if (!a || !b) return a === b
    return (
        a.mode === b.mode &&
        a.brightness === b.brightness &&
        a.speed === b.speed &&
        a.color.h === b.color.h &&
        a.color.s === b.color.s &&
        a.color.v === b.color.v &&
        (a.enabled ?? true) === (b.enabled ?? true)
    )
}

const SIM_KEYS: readonly (keyof SimLighting)[] = [
    'effect',
    'bright',
    'speed',
    'hue',
    'sat',
    'perKey',
    'underglow',
    'backlight',
]

/** Just the simulation fields of a store state (drops actions and extras). */
export function pickSim(s: SimLighting): SimLighting {
    return Object.fromEntries(
        SIM_KEYS.map((k) => [k, s[k]]),
    ) as unknown as SimLighting
}

/** True when two on-screen simulation states are the same. */
export function sameSim(a: SimLighting, b: SimLighting): boolean {
    return SIM_KEYS.every((k) => a[k] === b[k])
}

/**
 * The snapshot after the cached keyboard effect changes from `prev` to `next`.
 * The first read after connecting (null → state) becomes the snapshot;
 * disconnecting (→ null) clears it; edits in between leave it alone.
 */
export function baselineAfterEffect(
    baseline: RgbEffectState | null,
    next: RgbEffectState | null,
): RgbEffectState | null {
    if (!next) return null
    return baseline ?? next
}

/** Whether "Undo changes" has anything to do. */
export function canUndoEffect(
    current: RgbEffectState | null,
    baseline: RgbEffectState | null,
): boolean {
    return !!current && !!baseline && !sameEffect(current, baseline)
}
