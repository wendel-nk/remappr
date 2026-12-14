// Pattern check: no GoF pattern (-) — rejected — a presentational
// placeholder with one timer; nothing to abstract.
//
// What a board's box shows while the keyboard's layout is being looked up
// online (a VIA board's first connect): the board's empty case, or a dashed
// outline for a keyboard drawn without one, where the board will appear and
// at its size, so the keys simply fill in when the layout arrives. A quick
// find shows nothing more; a slow one adds a yellow flag saying what's
// happening, and the case starts to pulse.
import { LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

// The cases' own look (ClassicCase, Nk65Case): the same theme variables,
// and their corner radius in key units.
const CASE_LOOK = {
    classicTkl: {
        radius: 0.4,
        background: 'var(--nk-classic-case, #D3C9B0)',
        border: '1px solid var(--nk-classic-case-line, #B8AE96)',
        boxShadow:
            'var(--nk-classic-case-shadow, 0 18px 40px rgba(64, 52, 24, .2), 0 2px 6px rgba(64, 52, 24, .12))',
    },
    nk65: {
        radius: 0.32,
        background: 'var(--nk-case, #D6CCDB)',
        border: '1px solid var(--nk-case-line, #BDB0C4)',
        boxShadow:
            'var(--nk-case-shadow, 0 18px 40px rgba(38, 22, 48, .2), 0 2px 6px rgba(38, 22, 48, .12))',
    },
} as const

/** How long a lookup runs before the flag shows. A NovelKeys board's layout
 *  usually arrives well inside it. */
const FLAG_DELAY_MS = 400

export function BoardLoading({
    caseOf,
    inset,
    oneU,
}: {
    /** The case to draw, or null for a dashed outline. */
    caseOf: keyof typeof CASE_LOOK | null
    /** Space around the board in the box, in px (the stage's fit padding). */
    inset: number
    /** One key unit as a CSS length, for the case's corner radius. */
    oneU: string
}): JSX.Element {
    const [slow, setSlow] = useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setSlow(true), FLAG_DELAY_MS)
        return (): void => clearTimeout(timer)
    }, [])

    const look = caseOf ? CASE_LOOK[caseOf] : null
    return (
        <div
            data-board-loading=""
            className="absolute inset-0 z-10"
            style={{ padding: inset }}
        >
            <div
                aria-hidden
                className={`size-full ${look ? '' : 'border border-dashed border-muted-foreground'} ${slow ? 'motion-safe:animate-pulse' : ''}`}
                style={
                    look
                        ? {
                              borderRadius: `calc(${oneU} * ${look.radius})`,
                              background: look.background,
                              border: look.border,
                              boxShadow: look.boxShadow,
                          }
                        : undefined
                }
            />
            <div
                role="status"
                className="absolute inset-0 flex items-center justify-center"
            >
                {slow ? (
                    <span className="inline-flex items-center gap-2 bg-[var(--nk-flag)] px-3 py-1.5 text-[12px] font-semibold uppercase leading-4 tracking-[.04em] text-black">
                        <LoaderCircle
                            aria-hidden
                            className="size-3.5 shrink-0 motion-safe:animate-spin"
                        />
                        Finding this keyboard’s layout…
                    </span>
                ) : null}
            </div>
        </div>
    )
}
