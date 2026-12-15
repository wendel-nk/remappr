// pattern-check: skip — one button shared by both looks of the lighting controls
//
// "Undo changes": puts the lighting back to the snapshot taken when it was
// first read (or last saved). Disabled while nothing differs from it.
export function UndoChangesButton({
    onUndo,
    canUndo,
    className,
}: {
    onUndo?: () => void
    canUndo: boolean
    className: string
}): JSX.Element | null {
    if (!onUndo) return null
    return (
        <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className={className}
        >
            Undo changes
        </button>
    )
}
