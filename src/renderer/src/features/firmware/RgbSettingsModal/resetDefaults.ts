// pattern-check: skip — pure helper deciding how the lighting reset button behaves
//
// "Reset to defaults" only means something when the defaults are known. The
// demo simulation has its own (SIM_DEFAULTS); a connected keyboard's firmware
// (QMK/VIA, ZMK) has no command that reports its factory lighting settings, and
// re-reading the keyboard only returns what the controls already show. So the
// button is live for the simulation and unavailable, with the reason as its
// tooltip, for a keyboard.

/** Why a connected keyboard's lighting can't be reset to defaults.
 *  `undoLabel` names the button that goes back to the saved settings, when
 *  the keyboard has one ("Undo changes" on the panel, "Discard" on the sheet). */
export function resetUnavailableReason(undoLabel?: string): string {
    return undoLabel
        ? `This keyboard doesn't report its factory lighting settings. Use ${undoLabel} to go back to what's saved on it.`
        : "This keyboard doesn't report its factory lighting settings, so there are no defaults to reset to."
}

export interface ResetButtonState {
    /** True when the button can't act; it stays focusable so the reason
     *  (the tooltip) can still be read. */
    unavailable: boolean
    /** Tooltip / accessible description; set only when unavailable. */
    title?: string
    onClick: () => void
}

/** The reset button's state from the binding's callback (present = the
 *  defaults are known) and, when absent, the reason. Pressing an unavailable
 *  button tells the reason through `notify` (a toast), since a hover tooltip
 *  never shows on touch or keyboard focus. */
export function resetButtonState(
    onReset: (() => void) | undefined,
    reason: string | undefined,
    notify: (message: string) => void,
): ResetButtonState {
    if (onReset) return { unavailable: false, onClick: onReset }
    const title = reason ?? 'Defaults are not available for this lighting.'
    return {
        unavailable: true,
        title,
        onClick: () => notify(title),
    }
}
