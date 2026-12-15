// pattern-check: skip — session zustand slice caching the device's last-read RGB effect
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { RgbEffectState } from '@firmware/service'
import { baselineAfterEffect } from '@/stores/lightingUndo'

/**
 * Cache of the connected keyboard's global RGB effect (brightness/effect/speed/
 * colour, device 0–255). Read ONCE on connect (HID is serialized + slow), then
 * reused by the on-screen glow and the RGB modal so opening the modal is instant
 * instead of firing four serial HID reads. Writes update it optimistically.
 *
 * `baseline` is what "Undo changes" goes back to: the first effect read after
 * connecting, moved to the current effect when the user saves to the keyboard
 * (markSaved) or the firmware discards its preview (setBaseline). Cleared
 * (clear) by connectionStore on every service change, so one keyboard's
 * snapshot can never be written onto another.
 */
interface RgbEffectStoreState {
    effect: RgbEffectState | null
    baseline: RgbEffectState | null
    setEffect: (effect: RgbEffectState | null) => void
    setBaseline: (baseline: RgbEffectState | null) => void
    /** The current effect is now saved on the keyboard: undo returns here. */
    markSaved: () => void
    /** Forget the effect and its snapshot (the connection changed). */
    clear: () => void
}

const useRgbEffectStore = create<RgbEffectStoreState>()(
    devtools((set) => ({
        effect: null,
        baseline: null,
        setEffect: (effect) =>
            set((s) => ({
                effect,
                baseline: baselineAfterEffect(s.baseline, effect),
            })),
        setBaseline: (baseline) => set({ baseline }),
        markSaved: () => set((s) => ({ baseline: s.effect })),
        clear: () => set({ effect: null, baseline: null }),
    })),
)

export default useRgbEffectStore
