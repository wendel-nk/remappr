// Pattern check: no GoF pattern (-) — rejected — one piece of UI state (the
// editor's open section) in a store, so the header tabs, the pages and any
// "go to…" link stay decoupled. Session-only, like the sheet stores.
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

/** The editor's top-level sections, in tab order. */
export type AppSection =
    | 'keymap'
    | 'lighting'
    | 'macros'
    | 'advanced'
    | 'test'
    | 'device'

interface SectionState {
    section: AppSection
    setSection: (section: AppSection) => void
}

const useSectionStore = create<SectionState>()(
    devtools((set) => ({
        section: 'keymap',
        setSection: (section) => set({ section }),
    })),
)

export default useSectionStore
