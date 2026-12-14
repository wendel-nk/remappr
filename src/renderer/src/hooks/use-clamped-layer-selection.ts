// Pattern check: no GoF pattern (-) — rejected — one effect keeping the layer
// selection in range as layers come and go, shared by the sidebar's layer list
// and the shell's layer bar.
import { useEffect, useRef } from 'react'
import useLayerSelectionStore from '@/stores/layerSelectionStore'

/** Keeps the selected layer index within `layerCount` layers, except while a
 *  just-added layer is on its way in (the selection moves to it first). */
export function useClampedLayerSelection(layerCount: number): void {
    const selectedLayerIndex = useLayerSelectionStore(
        (s) => s.selectedLayerIndex,
    )
    const setSelectedLayerIndex = useLayerSelectionStore(
        (s) => s.setSelectedLayerIndex,
    )

    const previousLengthRef = useRef<number>(layerCount)
    useEffect(() => {
        const currentLength = layerCount
        const previousLength = previousLengthRef.current

        const awaitingNewLayer =
            selectedLayerIndex === previousLength &&
            currentLength === previousLength

        if (
            currentLength > 0 &&
            selectedLayerIndex >= currentLength &&
            !awaitingNewLayer
        ) {
            setSelectedLayerIndex(currentLength - 1)
        }
        if (selectedLayerIndex < 0) {
            setSelectedLayerIndex(0)
        }
        previousLengthRef.current = currentLength
    }, [layerCount, selectedLayerIndex, setSelectedLayerIndex])
}
