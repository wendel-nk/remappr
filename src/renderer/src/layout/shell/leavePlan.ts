// Pattern check: no GoF pattern (-) — rejected — a pure decision over three
// flags; no state, nothing to abstract.
//
// What leaving a keyboard for the start page takes, from where its edits
// stand. Nothing waiting: leave. Edits that auto-save but haven't yet: save
// them, then leave. Edits waiting for Save to keyboard: ask first.
export type LeavePlan = 'leave' | 'save-first' | 'confirm'

export function leavePlan({
    managed,
    autosave,
    unsaved,
}: {
    /** Edits go through the Save controls (not the demo or a read-only view). */
    managed: boolean
    /** Auto-save is on. */
    autosave: boolean
    /** Edits the keyboard hasn't saved yet. */
    unsaved: boolean
}): LeavePlan {
    if (!managed || !unsaved) return 'leave'
    return autosave ? 'save-first' : 'confirm'
}
