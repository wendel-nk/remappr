// pattern-check: skip — session zustand flag shared by the layout lookup and the boards
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

/**
 * Whether the connected keyboard's layout is being looked up online. A VIA
 * board can't say where its keys sit, so until its definition is found the
 * app only has a placeholder grid for it; while this is true, `useLayout`
 * reports no layout and the boards show a loading state instead of the grid.
 * Set by AutoLayoutResolver; session-only.
 */
interface LayoutLookupState {
    finding: boolean
    setFinding: (finding: boolean) => void
}

const useLayoutLookupStore = create<LayoutLookupState>()(
    devtools((set) => ({
        finding: false,
        setFinding: (finding) => set({ finding }),
    })),
)

export default useLayoutLookupStore
