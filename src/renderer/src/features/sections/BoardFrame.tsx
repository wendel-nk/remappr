// Pattern check: no GoF pattern (-) — rejected — a sizing wrapper; arithmetic
// on the layout's extent, nothing to abstract.
//
// Gives the editor's board (KeyboardView, a pannable stage that fits itself
// to its box) a box shaped like the board, so the fitted keyboard spans the
// page width instead of a guessed height. Mirrors PhysicalLayoutCanvas's fit:
// 48px padding each side, and with the board's case (the NK65v2's or the
// Classic TKL's) its bezels all round (the stage centres the whole case).
// While the keyboard's layout is being looked up, it shows the board's
// empty case in its place (BoardLoading).
import type { ReactNode } from 'react'
import { caseBezels, keysExtent } from '@/features/keymap/keyboard/nkBoard'
import { useNkBoard } from '@/features/keymap/keyboard/useNkBoard'
import { usePhysicalLayoutChoice } from '@/layout/shell/physicalLayout'
import useLayoutLookupStore from '@/stores/layoutLookupStore'
import useUserSettingsStore from '@/stores/userSettingsStore'
import { BoardLoading } from './BoardLoading'

const FIT_PADDING = 48
// A 60% board's shape, until the layout has loaded (a NovelKeys board's own
// is known before then: see keysExtent).
const FALLBACK_RATIO = 5 / 15

export function BoardFrame({
    children,
    maxWidth = 1096,
}: {
    children: ReactNode
    /** The widest the board's box grows, in px. */
    maxWidth?: number
}): JSX.Element {
    const choice = usePhysicalLayoutChoice()
    const capStyle = useUserSettingsStore((s) => s.capStyle)
    const board = useNkBoard()
    const finding = useLayoutLookupStore((s) => s.finding)
    const bezels = capStyle === 'nk65' ? caseBezels(board) : null

    const keys = choice?.layouts?.[choice.selected]?.keys ?? []
    let right = 0
    let bottom = 0
    for (const k of keys) {
        // Layout units are hundredths of a key unit (U).
        right = Math.max(right, (k.x + k.w) / 100)
        bottom = Math.max(bottom, (k.y + k.h) / 100)
    }
    if (right === 0 || bottom === 0) {
        const known = keysExtent(board)
        if (known) {
            right = known.w
            bottom = known.h
        }
    }
    const w = right + (bezels ? 2 * bezels.side : 0)
    const h = bottom + (bezels ? bezels.top + bezels.bottom : 0)
    const ratio = right > 0 && bottom > 0 ? h / w : FALLBACK_RATIO
    const span = `min(100cqw, ${maxWidth}px) - ${2 * FIT_PADDING}px`

    return (
        <div className="w-full" style={{ containerType: 'inline-size' }}>
            <div
                className="relative mx-auto"
                style={{
                    width: `min(100%, ${maxWidth}px)`,
                    height: `calc((${span}) * ${ratio.toFixed(4)} + ${2 * FIT_PADDING}px)`,
                }}
            >
                {children}
                {finding ? (
                    <BoardLoading
                        caseOf={bezels && board !== 'other' ? board : null}
                        inset={FIT_PADDING}
                        oneU={w > 0 ? `((${span}) / ${w.toFixed(4)})` : '0px'}
                    />
                ) : null}
            </div>
        </div>
    )
}
