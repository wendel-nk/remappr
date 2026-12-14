// Pattern check: no GoF pattern (-) — rejected — a React context carrying the
// shell's one useLayout() instance to the pages that pick or measure the
// physical layout; plain plumbing.
import { createContext, useContext } from 'react'
import type { PhysicalLayout } from '@firmware/types'

export interface PhysicalLayoutChoice {
    layouts: PhysicalLayout[] | undefined
    selected: number
    /** Switches the layout as one undoable step. */
    select: (index: number) => void
}

export const PhysicalLayoutContext = createContext<PhysicalLayoutChoice | null>(
    null,
)

/** The shell's physical layouts and the chosen one (null outside the shell). */
export function usePhysicalLayoutChoice(): PhysicalLayoutChoice | null {
    return useContext(PhysicalLayoutContext)
}
