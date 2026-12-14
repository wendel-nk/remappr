// Pattern check: no GoF pattern (-) — rejected — the editor's keymap loading
// and physical-layout effects, lifted out of the sidebar (Drawer) so any editor
// shell can mount them; effects only, no abstraction warranted.
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { produce } from 'immer'

import type { Keymap } from '@firmware/types'
import type { useLayout } from '@/hooks/use-layouts'
import useConnectionStore from '@/stores/connectionStore'
import useKeymapStore from '@/stores/keymapStore'
import useLayerSelectionStore from '@/stores/layerSelectionStore'
import undoRedoStore from '@/stores/undoRedoStore'

/** One useLayout() instance. Its state is per call, so the loader and the
 *  layout picker must share the same one, as they did inside the sidebar. */
type LayoutState = ReturnType<typeof useLayout>

/** Loads the connected keyboard's keymap and keeps the chosen physical layout
 *  applied on the device. Mount once per editor. */
export function useKeymapLoader({
    layouts,
    selectedPhysicalLayoutIndex,
}: LayoutState): void {
    const service = useConnectionStore((s) => s.service)
    const setSelectedLayerIndex = useLayerSelectionStore(
        (s) => s.setSelectedLayerIndex,
    )
    const setKeymap = useKeymapStore((s) => s.setKeymap)
    const resetKeymap = useKeymapStore((s) => s.resetKeymap)

    // Fetch keymap when service changes
    useEffect(() => {
        if (!service) {
            resetKeymap()
            return
        }

        let ignore = false

        async function fetchKeymap(): Promise<void> {
            if (!service) return
            try {
                const km = await service.getKeymap()
                if (!ignore) setKeymap(km)
            } catch (e) {
                console.error('Failed to fetch keymap', e)
            }
        }

        fetchKeymap()
        return (): void => {
            ignore = true
        }
    }, [service, setKeymap, resetKeymap])

    // Reset the layer selection whenever the service is swapped
    useEffect(() => {
        setSelectedLayerIndex(0)
    }, [service, setSelectedLayerIndex])

    // Guarded by (service, index): the `layouts` array gets a fresh identity on
    // every layout-changed refetch, which used to re-issue the RPC (and replace
    // the keymap) without the selection actually changing.
    const appliedLayoutRef = useRef<{ svc: unknown; idx: number } | null>(null)
    useEffect(() => {
        if (!service || !layouts) return
        if (
            appliedLayoutRef.current?.svc === service &&
            appliedLayoutRef.current.idx === selectedPhysicalLayoutIndex
        ) {
            return
        }
        appliedLayoutRef.current = {
            svc: service,
            idx: selectedPhysicalLayoutIndex,
        }

        void (async () => {
            try {
                const km = await service.setActivePhysicalLayout(
                    selectedPhysicalLayoutIndex,
                )
                setKeymap(km)
            } catch (e) {
                console.error('Failed to set active physical layout', e)
            }
        })()
    }, [service, layouts, selectedPhysicalLayoutIndex, setKeymap])
}

/** Switches the physical layout as one undoable step. */
export function useSelectPhysicalLayout({
    selectedPhysicalLayoutIndex,
    setSelectedPhysicalLayoutIndex,
}: LayoutState): (index: number) => void {
    const doIt = undoRedoStore((s) => s.doIt)

    return useCallback(
        (i: number): void => {
            const oldLayout = selectedPhysicalLayoutIndex
            doIt?.(async (): Promise<() => Promise<void>> => {
                setSelectedPhysicalLayoutIndex(i)

                return async (): Promise<void> => {
                    setSelectedPhysicalLayoutIndex(oldLayout)
                }
            })
        },
        [doIt, selectedPhysicalLayoutIndex, setSelectedPhysicalLayoutIndex],
    )
}

/** The keymap store's setter, taking an immer-style updater (what LayerPicker
 *  and the layer tabs edit with). */
export function useKeymapDraftSetter(): (
    updater: (draft: Keymap) => void,
) => void {
    const setKeymap = useKeymapStore((s) => s.setKeymap)
    return useMemo(
        () => (updater: (draft: Keymap) => void) => {
            setKeymap((prev: Keymap | undefined): Keymap | undefined => {
                if (!prev) return prev
                return produce(prev, updater)
            })
        },
        [setKeymap],
    )
}
