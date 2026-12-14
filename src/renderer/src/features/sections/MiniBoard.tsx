// Pattern check: no GoF pattern (-) — rejected — presentational composition of
// the board's own bindings, case and canvas at a fitted size; no abstraction.
//
// A small, still picture of the keyboard's base layer, in its own case (the
// NK65v2's for an NK65, the Classic TKL's for a Classic TKL), optionally with
// some keys picked out (the advanced keys' "On the keyboard" panel, the
// Device page's summary). Sized to its container's width; not interactive.
// BoardPicture draws any set of keys the same way (the start page's saved
// snapshots), for whichever board they are.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'

import { BoardCase } from '@/features/keymap/keyboard/BoardCase'
import { caseBezels, type NkBoard } from '@/features/keymap/keyboard/nkBoard'
import { useNkBoard } from '@/features/keymap/keyboard/useNkBoard'
import {
    PhysicalLayoutCanvas,
    type KeyPosition,
} from '@/features/keymap/keyboard/PhysicalLayoutCanvas'
import { useStageBindings } from '@/features/keymap/keyboard/stage/useStageBindings'
import { useLayout } from '@/hooks/use-layouts'
import useKeymapStore from '@/stores/keymapStore'

const NO_HEAT: Record<string, number> = {}
const NONE = (): boolean => false
const NO_KEYS = new Set<number>()

/** A still picture of a board's keys, fitted to its container's width, in
 *  that board's case (none for a keyboard that isn't a NovelKeys board). */
export function BoardPicture({
    positions,
    label,
    selected = NO_KEYS,
    board = 'nk65',
}: {
    positions: KeyPosition[]
    /** What the picture shows, for screen readers. */
    label: string
    /** Indexes of the keys to pick out. */
    selected?: Set<number>
    /** Which board the keys are, for its caps and case. */
    board?: NkBoard
}): JSX.Element {
    const ref = useRef<HTMLDivElement>(null)
    const [width, setWidth] = useState(0)
    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        const measure = (): void => setWidth(el.clientWidth)
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return (): void => ro.disconnect()
    }, [])

    const { right, bottom } = useMemo(
        () => ({
            right: Math.max(0, ...positions.map((p) => p.x + p.width)),
            bottom: Math.max(0, ...positions.map((p) => p.y + p.height)),
        }),
        [positions],
    )

    const bezels = caseBezels(board)
    const side = bezels ? bezels.side : 0
    const u = right > 0 ? width / (right + 2 * side) : 0

    return (
        <div ref={ref} role="img" aria-label={label} className="w-full">
            {u > 0 && (
                <div
                    aria-hidden
                    className="pointer-events-none"
                    style={
                        bezels
                            ? {
                                  padding: `${bezels.top * u}px ${bezels.side * u}px ${bezels.bottom * u}px`,
                              }
                            : undefined
                    }
                >
                    <div
                        className="relative"
                        style={{ width: right * u, height: bottom * u }}
                    >
                        <BoardCase
                            board={board}
                            positions={positions}
                            oneU={u}
                        />
                        <div className="absolute inset-0">
                            <PhysicalLayoutCanvas
                                positions={positions}
                                oneU={u}
                                hoverZoom={false}
                                tooltips={false}
                                showHeaderTag={false}
                                showCategoryDot={false}
                                selectedPositions={selected}
                                board={board}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export function MiniBoard({
    picked = NONE,
    label,
}: {
    /** Whether the key sending this HID usage, page-encoded, is picked out. */
    picked?: (usage: number) => boolean
    /** What the picture shows, for screen readers. */
    label: string
}): JSX.Element {
    const { layouts, selectedPhysicalLayoutIndex } = useLayout()
    const keymap = useKeymapStore((s) => s.keymap)
    const board = useNkBoard()
    const positions = useStageBindings({
        layouts,
        keymap,
        selectedPhysicalLayoutIndex,
        displayLayerIndex: 0,
        heatmapEnabled: false,
        heatmapCounts: NO_HEAT,
    })
    const selected = useMemo(() => {
        const set = new Set<number>()
        positions.forEach((p, i) => {
            if (p.hidUsage != null && picked(p.hidUsage)) set.add(i)
        })
        return set
    }, [positions, picked])

    return (
        <BoardPicture
            positions={positions}
            label={label}
            selected={selected}
            board={board}
        />
    )
}
