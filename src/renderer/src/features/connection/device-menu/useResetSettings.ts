// Pattern check: no GoF pattern (-) — rejected — the device's "restore stock
// settings" action, shared by the classic device menu and the Device page.
import { useCallback } from 'react'
import { toast } from 'sonner'
import useConnectionStore from '@/stores/connectionStore'
import undoRedoStore from '@/stores/undoRedoStore'

/** Resets the keyboard to its stock settings, then reconnects the editor so
 *  every view reloads from the device. */
export function useResetSettings(): () => Promise<void> {
    const service = useConnectionStore((s) => s.service)
    const communication = useConnectionStore((s) => s.communication)
    const setService = useConnectionStore((s) => s.setService)
    const reset = undoRedoStore((s) => s.reset)

    return useCallback(async (): Promise<void> => {
        if (!service) return
        try {
            await service.resetSettings()
        } catch (e) {
            console.error('Failed to settings reset', e)
            toast.error('Failed to settings reset')
            return
        }

        reset()

        const currentService = service
        const currentCommunication = communication
        setService(null)

        setTimeout(() => {
            setService(currentService, currentCommunication ?? undefined)
        }, 0)
    }, [service, communication, reset, setService])
}
