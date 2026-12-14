// Pattern check: Observer (Tier 1) — extended — uses service.onPendingChangesChanged Observer instead of a pub-sub bridge.
//
// The keyboard's save state and its save / discard actions, lifted out of
// HistoryTools so the editor's status bar can show the same state. The
// save-mode sync is its own hook: mount it once per editor.
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'

import { capabilityWarnings } from '@firmware/config'
import { applySaveMode, isSaveModeManaged } from '@/lib/saveMode'
import useConnectionStore from '@/stores/connectionStore'
import useConfigStore from '@/stores/configStore'
import useUserSettingsStore from '@/stores/userSettingsStore'
import undoRedoStore from '@/stores/undoRedoStore'

export interface SaveControls {
    /** Edits are staged until saved (or auto-saved). False for the demo and
     *  read-only views, which have nothing to save. */
    managed: boolean
    /** Manual mode: staged edits wait for Save. */
    showSaveControls: boolean
    /** Auto mode: every edit is written to the keyboard as it's made. */
    autoSaveActive: boolean
    /** Staged edits are waiting for a save. */
    unsaved: boolean
    save: () => Promise<void>
    discard: () => Promise<void>
}

export function useSaveControls(): SaveControls {
    const service = useConnectionStore((s) => s.service)
    const setService = useConnectionStore((s) => s.setService)
    const communication = useConnectionStore((s) => s.communication)
    const reset = undoRedoStore((s) => s.reset)

    const [unsaved, setUnsaved] = useState<boolean>(false)
    // One Save button for every saveable firmware, driven by the Auto-save
    // setting via the save-mode controller (lib/saveMode.ts — attached to
    // every saveable service at connect; mock 'none' and read-only views stay
    // unmanaged and get no save UI). Manual mode → Save/Discard (QMK-family
    // stages client-side, ZMK stages on-device); auto mode → the same button
    // is a pulsing Auto-save indicator (QMK-family writes through, ZMK
    // auto-commits debounced). Derived from the SETTING, not the service
    // proxy, so the UI flips in the same render as the switch. Undo/redo stay
    // for all (client-side edit history).
    const autosave = useUserSettingsStore((s) => s.autosave)
    const managed = !!service && isSaveModeManaged(service)

    useEffect(() => {
        if (!service) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setUnsaved(false)
            return
        }
        let cancelled = false
        ;(async () => {
            try {
                const pending = await service.refreshPendingChanges()
                if (!cancelled) setUnsaved(pending)
            } catch (e) {
                console.error('Failed to refresh pending changes', e)
            }
        })()
        const off = service.onPendingChangesChanged((pending) => {
            setUnsaved(pending)
        })
        return (): void => {
            cancelled = true
            off()
        }
    }, [service])

    const save = useCallback(async (): Promise<void> => {
        if (!service) return
        try {
            await service.commit()
            // The push succeeded, but a device silently ignores config fields
            // its firmware is too old to honor (§7.4.1 feature bitmask). Warn so
            // the user knows to update the firmware instead of chasing a
            // "setting had no effect" ghost. `limits` is present only once
            // GET_LIMITS answered, so firmwares without it never warn.
            const config = useConfigStore.getState().config
            const featureBitmask = service.limits?.featureBitmask
            if (config && featureBitmask !== undefined) {
                const warnings = capabilityWarnings(config, featureBitmask)
                if (warnings.length === 1) toast.warning(warnings[0].message)
                else if (warnings.length > 1)
                    toast.warning(
                        `Saved — but this firmware ignores ${warnings.length} settings you configured. Update the firmware to use them.`,
                    )
            }
        } catch (e) {
            console.error('Failed to save changes', e)
            // Adapters throw a descriptive reason (e.g. ZMK maps its
            // SaveChangesErrorCode); surface it so the user knows WHY.
            toast.error(
                e instanceof Error ? e.message : 'Failed to save changes',
            )
        }
    }, [service])

    const discard = useCallback(async (): Promise<void> => {
        if (!service) return
        try {
            await service.discardChanges()
        } catch (e) {
            console.error('Failed to discard changes', e)
            toast.error(`Failed to discard changes`)
        }

        reset()
        setService(service, communication ?? undefined)
    }, [service, communication, reset, setService])

    return {
        managed,
        showSaveControls: managed && !autosave,
        autoSaveActive: managed && autosave,
        unsaved,
        save,
        discard,
    }
}

/** Keeps the live service's save mode in step with the Auto-save setting.
 *  Mount once per editor. */
export function useSaveModeSync(): void {
    const service = useConnectionStore((s) => s.service)
    const autosave = useUserSettingsStore((s) => s.autosave)

    // Sync the live service's save-mode flag with the setting. No service
    // swap, no reconnect work — the controller flips in place. Turning auto ON
    // flushes staged edits first; on flush failure the setting reverts and the
    // edits stay staged.
    useEffect(() => {
        if (!service || !isSaveModeManaged(service)) return
        applySaveMode(service, autosave).catch((e: unknown) => {
            toast.error(
                e instanceof Error
                    ? e.message
                    : 'Failed to save staged changes',
            )
            useUserSettingsStore.getState().setAutosave(false)
        })
    }, [autosave, service])
}
