// pattern-check: skip mechanical port — useLayout now reads from service.getPhysicalLayouts() and uses neutral PhysicalLayout
import type { PhysicalLayout } from '@firmware/types'
import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react'
import useConnectionStore from '@/stores/connectionStore'
import useLayoutLookupStore from '@/stores/layoutLookupStore'

interface UseLayoutsReturn {
    layouts: PhysicalLayout[] | undefined
    setLayouts: Dispatch<SetStateAction<PhysicalLayout[] | undefined>>
    selectedPhysicalLayoutIndex: number
    setSelectedPhysicalLayoutIndex: Dispatch<SetStateAction<number>>
}

export function useLayout(): UseLayoutsReturn {
    const service = useConnectionStore((s) => s.service)
    // While the keyboard's real layout is being looked up, the service only
    // has a placeholder grid: report no layout so nothing draws or saves it.
    const finding = useLayoutLookupStore((s) => s.finding)

    const [layouts, setLayouts] = useState<PhysicalLayout[] | undefined>(
        undefined,
    )
    const [selectedPhysicalLayoutIndex, setSelectedPhysicalLayoutIndex] =
        useState<number>(0)

    useEffect((): void | (() => void) => {
        if (!service) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setLayouts(undefined)
            return
        }

        let isCancelled = false

        const fetchLayouts = async (resetSelected: boolean): Promise<void> => {
            try {
                const got = await service.getPhysicalLayouts()
                if (!isCancelled) {
                    setLayouts(got.layouts)
                    if (resetSelected) {
                        setSelectedPhysicalLayoutIndex(got.activeLayoutId)
                    }
                }
            } catch (error) {
                if (!isCancelled) {
                    console.error('Failed to fetch layouts:', error)
                    setLayouts(undefined)
                }
            }
        }

        setLayouts(undefined)

        const off = service.subscribe?.((n) => {
            if (n.topic === 'layout-changed') void fetchLayouts(false)
        })

        void fetchLayouts(true)

        return (): void => {
            isCancelled = true
            off?.()
        }
    }, [service])

    // When a lookup ends, read the layouts once more without blanking them:
    // the found layout has usually arrived already, hidden, through its
    // change notice; this catches an adapter that sends none.
    const wasFinding = useRef(finding)
    useEffect((): void | (() => void) => {
        const ended = wasFinding.current && !finding
        wasFinding.current = finding
        if (!ended || !service) return
        let isCancelled = false
        service
            .getPhysicalLayouts()
            .then((got) => {
                if (!isCancelled) setLayouts(got.layouts)
            })
            .catch((error) => {
                console.error('Failed to fetch layouts:', error)
            })
        return (): void => {
            isCancelled = true
        }
    }, [service, finding])

    return {
        layouts: finding ? undefined : layouts,
        setLayouts,
        selectedPhysicalLayoutIndex,
        setSelectedPhysicalLayoutIndex,
    }
}
