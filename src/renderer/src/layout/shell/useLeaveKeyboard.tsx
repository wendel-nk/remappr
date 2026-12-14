// Pattern check: no GoF pattern (-) — rejected — a hook over the save
// controls and the connection store; the decision itself is leavePlan's.
//
// Leaving a keyboard for the start page: the header's logo, the status bar's
// Disconnect (Exit demo in the demo) and the Device section's buttons all
// come here. Edits that auto-save are saved first. Edits waiting for Save to
// keyboard need a yes, and are then discarded, so a ZMK keyboard isn't left
// holding them unsaved.
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { useSaveControls } from '@/layout/toolbar/useSaveControls'
import useConnectionStore from '@/stores/connectionStore'
import { Modal } from '@/ui/modal'
import { leavePlan } from './leavePlan'

export function useLeaveKeyboard(): { leave: () => void; confirm: ReactNode } {
    const service = useConnectionStore((s) => s.service)
    const disconnect = useConnectionStore((s) => s.disconnect)
    const { managed, autoSaveActive, unsaved } = useSaveControls()
    const [asking, setAsking] = useState(false)

    const saveThenLeave = async (): Promise<void> => {
        try {
            await service?.commit()
        } catch (e) {
            toast.error(
                e instanceof Error ? e.message : 'Couldn’t save your changes',
            )
            setAsking(true)
            return
        }
        await disconnect()
    }

    const leave = (): void => {
        const plan = leavePlan({ managed, autosave: autoSaveActive, unsaved })
        if (plan === 'confirm') setAsking(true)
        else if (plan === 'save-first') void saveThenLeave()
        else void disconnect()
    }

    const discardAndLeave = async (): Promise<void> => {
        try {
            await service?.discardChanges()
        } catch (e) {
            console.warn('Failed to discard changes before leaving', e)
        }
        await disconnect()
    }

    return {
        leave,
        confirm: (
            <Modal
                opened={asking}
                onClose={(): void => setAsking(false)}
                onOk={discardAndLeave}
                success="Leave without saving"
                close="Cancel"
                title="Leave without saving?"
                description="Your changes aren’t saved to the keyboard yet. If you leave now, you’ll lose them."
            />
        ),
    }
}
