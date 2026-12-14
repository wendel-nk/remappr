// Pattern check: no GoF pattern (-) — rejected — one store selector run
// through nkBoardFor; no abstraction.
//
// Which NovelKeys board the connected keyboard is, so it's drawn in its own
// caps and case. With nothing connected there's no board to tell apart, so
// it's drawn as an NK65.
import useConnectionStore from '@/stores/connectionStore'
import { nkBoardFor, type NkBoard } from './nkBoard'

export function useNkBoard(): NkBoard {
    const name = useConnectionStore((s) => s.service?.deviceInfo.name)
    return name == null ? 'nk65' : nkBoardFor(name)
}
