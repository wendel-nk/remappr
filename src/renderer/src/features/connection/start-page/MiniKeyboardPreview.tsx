// Pattern check: no GoF pattern (-) — rejected — presentational mapper from cached PreviewKey[]
// (or a generic fallback board) to PhysicalLayoutCanvas positions; no abstraction.
import { useMemo } from 'react'

import {
    capAccentFor,
    nkBoardFor,
    type NkBoard,
} from '@/features/keymap/keyboard/nkBoard'
import {
    PhysicalLayoutCanvas,
    type KeyPosition,
} from '@/features/keymap/keyboard/PhysicalLayoutCanvas'
import { BoardPicture } from '@/features/sections/MiniBoard'
import type { KeyCategory } from '@/lib/keymap/keyCategory'
import type { PreviewKey } from '@/stores/devicePreviewStore'
import useUserSettingsStore from '@/stores/userSettingsStore'

// A generic split-ish 3×5 cluster used purely as a visual flourish when no real
// layout has been cached yet (device never connected).
const ROW_CATEGORIES: KeyCategory[][] = [
    ['num', 'alpha', 'alpha', 'alpha', 'nav'],
    ['mod', 'alpha', 'alpha', 'alpha', 'edit'],
    ['layer', 'alpha', 'alpha', 'punct', 'system'],
]

const MINI_POSITIONS: KeyPosition[] = ROW_CATEGORIES.flatMap((row, y) =>
    row.map((category, x) => ({
        id: `mini-${y}-${x}`,
        x,
        y,
        width: 1,
        height: 1,
        category,
    })),
)

function toPositions(
    keys: PreviewKey[],
    nk: boolean,
    board: NkBoard,
): KeyPosition[] {
    // A snapshot saved before keys carried their usage can't tell which caps
    // are the set's second colour: it shows them all in the first.
    const accentOf = keys.some((k) => k.usage != null)
        ? capAccentFor(board)
        : (): boolean => false
    return keys.map((k, i) => ({
        id: `prev-${i}`,
        // The stock caps print the set's legend from the usage, as the Keymap
        // board does; a snapshot saved without one shows the text.
        ...(nk && {
            hidUsage: k.usage,
            accentCap: accentOf(k.usage),
            tapText: k.tap,
        }),
        x: k.x,
        y: k.y,
        width: k.width,
        height: k.height,
        r: k.r,
        rx: k.rx,
        ry: k.ry,
        category: k.category,
        holdTap: k.hold
            ? {
                  tap: <span>{k.tap}</span>,
                  hold: <span>{k.hold}</span>,
              }
            : undefined,
        children: k.hold ? undefined : <span>{k.tap}</span>,
    }))
}

interface MiniKeyboardPreviewProps {
    /** Cached real base-layer keys; when omitted a generic board is drawn. */
    keys?: PreviewKey[]
    oneU?: number
    /** The keyboard's name: the picture's label, and which NovelKeys board it
     *  is (for its caps and case). */
    name?: string
}

export function MiniKeyboardPreview({
    keys,
    oneU = 14,
    name,
}: MiniKeyboardPreviewProps): JSX.Element {
    const nk = useUserSettingsStore((s) => s.capStyle) === 'nk65'
    const board = nkBoardFor(name)
    const hasKeys = !!keys && keys.length > 0
    const positions = useMemo(
        () =>
            keys && keys.length > 0
                ? toPositions(keys, nk, board)
                : MINI_POSITIONS,
        [keys, nk, board],
    )
    // NovelKeys look: the board as the editor draws it, at a size that reads.
    if (nk && hasKeys) {
        return (
            <div className="w-full max-w-[440px]">
                <BoardPicture
                    positions={positions}
                    label={name ? `${name} layout` : 'Keyboard layout'}
                    board={board}
                />
            </div>
        )
    }
    return (
        <div
            className="pointer-events-none leading-[0]"
            style={{
                maskImage:
                    'radial-gradient(130% 130% at 50% 50%, #000 72%, transparent)',
                WebkitMaskImage:
                    'radial-gradient(130% 130% at 50% 50%, #000 72%, transparent)',
            }}
        >
            <PhysicalLayoutCanvas
                positions={positions}
                oneU={oneU}
                hoverZoom={false}
                capStyleOverride="sculpted"
                colorModeOverride="subtle"
                showHeaderTag={false}
                showCategoryDot={false}
            />
        </div>
    )
}
