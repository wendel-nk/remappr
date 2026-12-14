// Pattern check: no GoF pattern (-) — rejected — picks one of two
// presentational cases by board; no abstraction.
//
// The case drawn behind a board's keys: the NK65v2's for an NK65, the
// Classic TKL's for a Classic TKL, none for any other keyboard.
import type { KeyLightInput } from '@/features/lighting/engine'
import { ClassicCase } from './classicTkl/ClassicCase'
import { Nk65Case } from './nk65/Nk65Case'
import type { NkBoard } from './nkBoard'

interface CellLike {
    x: number
    y: number
    width: number
    height: number
}

export function BoardCase({
    board,
    positions,
    oneU,
    lights,
}: {
    board: NkBoard
    positions: CellLike[]
    oneU: number
    lights?: ReadonlyArray<KeyLightInput | null> | null
}): JSX.Element | null {
    if (board === 'classicTkl')
        return <ClassicCase positions={positions} oneU={oneU} lights={lights} />
    if (board === 'nk65')
        return <Nk65Case positions={positions} oneU={oneU} lights={lights} />
    return null
}
