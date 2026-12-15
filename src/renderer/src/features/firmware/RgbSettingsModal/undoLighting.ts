// pattern-check: skip — the keyboard side of "Undo changes", kept out of the component so it can be tested
//
// Writes the snapshot back to a connected keyboard through the same ordered
// preview queue as every other lighting edit, so a Save pressed meanwhile
// (which flushes that queue first) waits for it, and nothing older lands after.
import type { RgbEffectState } from '@firmware/service'

import type { PreviewWriteQueue } from './previewWriteQueue'

export interface UndoLightingDeps {
    queue: PreviewWriteQueue<RgbEffectState>
    /** The snapshot to go back to. */
    target: RgbEffectState
    /** What the controls showed before Undo (the fallback if a re-read fails). */
    previous: RgbEffectState | null
    /** Update the cached effect (controls + glow). */
    setCached: (effect: RgbEffectState) => void
    /** Read the keyboard's effect, to show the truth after a failed write. */
    read?: () => Promise<RgbEffectState>
}

/**
 * Show the snapshot at once and write it in place of any not-yet-sent preview.
 * Resolves true when the keyboard took it. If the write fails, the controls go
 * back to what the keyboard actually has (re-read, else the state before Undo)
 * so they never claim the snapshot is live, and the error is rethrown.
 */
export async function undoLighting({
    queue,
    target,
    previous,
    setCached,
    read,
}: UndoLightingDeps): Promise<true> {
    // Queue the snapshot synchronously: it replaces any not-yet-sent edit
    // (that edit is dropped), and a Save that flushes the queue from here on
    // sends it and waits for it. flush() also waits for a write in flight.
    setCached(target) // instant UI + glow
    queue.schedule(target)
    try {
        await queue.flush()
        return true
    } catch (error) {
        let actual = previous
        try {
            if (read) actual = await read()
        } catch {
            // keep `previous`
        }
        if (actual) setCached(actual)
        throw error
    }
}
