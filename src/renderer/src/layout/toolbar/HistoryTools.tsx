// Pattern check: Observer (Tier 1) — extended — uses service.onPendingChangesChanged Observer instead of a pub-sub bridge.
//
// The history cluster: undo · redo · discard · the save pill. The save state
// and save-mode sync live in useSaveControls (shared with the status bar), so
// an undo push no longer re-renders every other control in the header.
import { Redo2, Save, Trash2, Undo2 } from 'lucide-react'

import undoRedoStore from '@/stores/undoRedoStore'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip'
import { ToolbarButton } from './ToolbarButton'
import { useSaveControls, useSaveModeSync } from './useSaveControls'

export function HistoryTools(): JSX.Element {
    const undo = undoRedoStore((s) => s.undo)
    const redo = undoRedoStore((s) => s.redo)
    // Derived booleans (not the canUndo/canRedo getter fns) so the buttons
    // still re-render exactly when the stacks flip empty ⇄ non-empty.
    const canUndo = undoRedoStore((s) => s.undoStack.length > 0)
    const canRedo = undoRedoStore((s) => s.redoStack.length > 0)
    const { showSaveControls, autoSaveActive, unsaved, save, discard } =
        useSaveControls()
    useSaveModeSync()

    return (
        <>
            <ToolbarButton
                icon={Undo2}
                tooltip="Undo"
                label="Undo"
                disabled={!canUndo}
                onClick={undo}
            />
            <ToolbarButton
                icon={Redo2}
                tooltip="Redo"
                label="Redo"
                disabled={!canRedo}
                onClick={redo}
            />
            {showSaveControls && (
                <ToolbarButton
                    icon={Trash2}
                    tooltip="Discard changes"
                    label="Discard"
                    disabled={!unsaved}
                    onClick={discard}
                />
            )}
            {(showSaveControls || autoSaveActive) && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            type="button"
                            disabled={autoSaveActive || !unsaved}
                            onClick={save}
                            data-dirty={unsaved && !autoSaveActive}
                            data-autosave={autoSaveActive}
                            className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors data-[dirty=false]:border-border data-[dirty=false]:bg-secondary data-[dirty=false]:text-muted-foreground data-[dirty=true]:border-transparent data-[dirty=true]:bg-primary data-[dirty=true]:text-primary-foreground data-[autosave=true]:animate-pulse data-[autosave=true]:border-primary/40 data-[autosave=true]:bg-primary/10 data-[autosave=true]:text-primary disabled:cursor-default disabled:opacity-100"
                        >
                            <Save className="size-3.5" />
                            {autoSaveActive
                                ? 'Auto-save'
                                : unsaved
                                  ? 'Save'
                                  : 'Saved'}
                            {unsaved && !autoSaveActive && (
                                <span className="size-1.5 rounded-full bg-current" />
                            )}
                        </button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>
                            {autoSaveActive
                                ? 'Auto-save is on — every change is written to the keyboard immediately. Toggle it in Settings → Communication.'
                                : 'Save keymap to keyboard'}
                        </p>
                    </TooltipContent>
                </Tooltip>
            )}
        </>
    )
}
