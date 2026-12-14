// pattern-check: skip — session zustand value shared by the editor's board and the key picker
import { create } from 'zustand'

/**
 * One key unit (U) in px on the editor's board, as it is fitted on screen.
 * The board (the pannable PhysicalLayoutCanvas) sets it while it is shown and
 * clears it when it goes, so the key picker can draw its caps in the same
 * units: a picked key looks the size it is on the keyboard. Session-only.
 */
interface BoardUnitState {
    oneU: number | undefined
    setOneU: (oneU: number | undefined) => void
}

const useBoardUnitStore = create<BoardUnitState>()((set) => ({
    oneU: undefined,
    setOneU: (oneU) => set({ oneU }),
}))

export default useBoardUnitStore
