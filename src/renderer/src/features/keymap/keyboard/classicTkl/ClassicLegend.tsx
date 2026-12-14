// Pattern check: no GoF pattern (-) — rejected — presentational faces for the
// Classic TKL caps' printed legends (the table lives in classicTkl.ts);
// rendering only, no abstraction warranted.
import type { CSSProperties, ReactNode } from 'react'
import {
    CLASSIC_GLYPH_SCALE,
    CLASSIC_LEGEND_FONT,
    type ClassicIcon,
    type ClassicLegend,
} from './classicTkl'
import { CapIcon } from '../nk65/Nk65Legend'
import { ICON_ONLY } from '../nk65/nk65'

// The caps' printed arrows: lines stroked, heads filled. Each icon's height on
// the cap is in key units (U); its stroke stays 0.03U whatever its size.
const HEAD = { fill: 'currentColor', stroke: 'none' }
const ICONS: Record<
    ClassicIcon,
    { w: number; h: number; height: number; paths: ReactNode }
> = {
    bksp: {
        w: 24,
        h: 12,
        height: 0.11,
        paths: (
            <>
                <path d="M23 6H8" />
                <path d="M1.5 6 9 1.5v9Z" {...HEAD} />
            </>
        ),
    },
    enter: {
        w: 32,
        h: 18,
        height: 0.21,
        paths: (
            <>
                <path d="M30 1.5V11H9" />
                <path d="M1.5 11 9 6.5v9Z" {...HEAD} />
            </>
        ),
    },
    shift: {
        w: 24,
        h: 24,
        height: 0.26,
        paths: <path d="M12 2 2.5 12h5v9.5h9V12h5Z" />,
    },
    tabl: {
        w: 32,
        h: 12,
        height: 0.12,
        paths: (
            <>
                <path d="M2 .5v11" />
                <path d="M31 6H11" />
                <path d="M3.5 6 11 1.5v9Z" {...HEAD} />
            </>
        ),
    },
    tabr: {
        w: 32,
        h: 12,
        height: 0.12,
        paths: (
            <>
                <path d="M30 .5v11" />
                <path d="M1 6h20" />
                <path d="M28.5 6 21 1.5v9Z" {...HEAD} />
            </>
        ),
    },
    up: {
        w: 14,
        h: 28,
        height: 0.28,
        paths: (
            <>
                <path d="M7 27V9" />
                <path d="M7 1 1 10h12Z" {...HEAD} />
            </>
        ),
    },
    down: {
        w: 14,
        h: 28,
        height: 0.28,
        paths: (
            <>
                <path d="M7 1v18" />
                <path d="M7 27 1 18h12Z" {...HEAD} />
            </>
        ),
    },
    left: {
        w: 28,
        h: 14,
        height: 0.14,
        paths: (
            <>
                <path d="M27 7H9" />
                <path d="M1 7 10 1v12Z" {...HEAD} />
            </>
        ),
    },
    right: {
        w: 28,
        h: 14,
        height: 0.14,
        paths: (
            <>
                <path d="M1 7h18" />
                <path d="M27 7 18 1v12Z" {...HEAD} />
            </>
        ),
    },
}

function CapArrow({ name, u }: { name: ClassicIcon; u: number }): JSX.Element {
    const icon = ICONS[name]
    return (
        <svg
            aria-hidden
            viewBox={`0 0 ${icon.w} ${icon.h}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={(0.03 * icon.h) / icon.height}
            style={{
                display: 'block',
                width: (u * icon.height * icon.w) / icon.h,
                height: u * icon.height,
                flex: 'none',
            }}
        >
            {icon.paths}
        </svg>
    )
}

/** A symbol as the caps print it: a few that Helvetica sets small are
 *  scaled up. */
function Glyph({ c }: { c: string }): JSX.Element {
    const k = CLASSIC_GLYPH_SCALE[c]
    return k ? (
        <span
            style={{
                display: 'inline-block',
                transform: `scale(${k})`,
                transformOrigin: '0 55%',
            }}
        >
            {c}
        </span>
    ) : (
        <>{c}</>
    )
}

const TYPE: CSSProperties = {
    display: 'flex',
    fontFamily: CLASSIC_LEGEND_FONT,
    fontWeight: 500,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
}
const FACE: CSSProperties = { ...TYPE, position: 'absolute', inset: 0 }
// The same face in the page's flow, sized by its legend: for single caps
// (the key editor's chips) rather than caps placed on the board.
const FLOW: CSSProperties = {
    ...TYPE,
    position: 'relative',
    flex: '1 1 auto',
    minWidth: 0,
}

/** One stock legend, filling the cap's top face. `u` is one key unit in px.
 *  `flow` sizes the face by its legend instead of filling a placed cap;
 *  `word` is the size of a word legend in U (the board prints 0.175). */
export function ClassicLegendFace({
    legend,
    u,
    flow = false,
    word = 0.175,
}: {
    legend: ClassicLegend
    u: number
    flow?: boolean
    word?: number
}): JSX.Element | null {
    const box = flow ? FLOW : FACE
    const side = `0 ${u * 0.11}px`
    switch (legend.kind) {
        case 'alpha':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'flex-start',
                        padding: `${u * 0.075}px ${u * 0.1}px`,
                        fontSize: u * 0.31,
                    }}
                >
                    {legend.text}
                </span>
            )
        case 'dual':
            return (
                <span
                    style={{
                        ...box,
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: u * 0.16,
                        padding: `${u * 0.1}px ${u * 0.11}px`,
                        fontSize: u * 0.21,
                    }}
                >
                    <span>
                        <Glyph c={legend.top} />
                    </span>
                    <span>
                        <Glyph c={legend.bottom} />
                    </span>
                </span>
            )
        case 'word':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'center',
                        padding: side,
                        fontSize: u * word,
                    }}
                >
                    {legend.word}
                </span>
            )
        case 'centered':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: u * word,
                    }}
                >
                    {legend.word}
                </span>
            )
        case 'row':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'center',
                        gap: u * 0.05,
                        padding: side,
                        fontSize: u * word,
                    }}
                >
                    <CapArrow name={legend.icon} u={u} />
                    <span>{legend.word}</span>
                </span>
            )
        case 'lines':
            return (
                <span
                    style={{
                        ...box,
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'flex-start',
                        gap: u * 0.04,
                        padding: side,
                        fontSize: u * word,
                    }}
                >
                    <span>{legend.lines[0]}</span>
                    <span>{legend.lines[1]}</span>
                </span>
            )
        case 'tab':
            return (
                <span
                    style={{
                        ...box,
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'flex-start',
                        gap: u * 0.045,
                        padding: side,
                        fontSize: u * word,
                    }}
                >
                    <CapArrow name="tabl" u={u} />
                    <span>{legend.word}</span>
                    <CapArrow name="tabr" u={u} />
                </span>
            )
        case 'icon':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <CapArrow name={legend.icon} u={u} />
                </span>
            )
        case 'media':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <CapIcon
                        name={legend.icon}
                        size={u * (ICON_ONLY[legend.icon] ?? 0.28)}
                    />
                </span>
            )
        case 'pad':
            return (
                <span
                    style={{
                        ...box,
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        padding: `${u * 0.075}px ${u * 0.1}px ${u * 0.08}px`,
                        fontSize: u * 0.31,
                    }}
                >
                    <span>
                        <Glyph c={legend.main} />
                    </span>
                    {legend.arrow ? (
                        <CapArrow name={legend.arrow} u={u * 0.6} />
                    ) : legend.sub ? (
                        <span style={{ fontSize: u * Math.min(word, 0.18) }}>
                            {legend.sub}
                        </span>
                    ) : null}
                </span>
            )
        case 'blank':
            return null
    }
}

/** Remappr's own legend (no stock printing for this key), set like the
 *  caps: one character large and top-left like a letter, anything longer as
 *  a word. */
export function ClassicTextFace({
    children,
    length,
    u,
    flow = false,
    word = 0.175,
}: {
    children: ReactNode
    length: number
    u: number
    flow?: boolean
    word?: number
}): JSX.Element {
    const letter = length <= 1
    return (
        <span
            style={{
                ...(flow ? FLOW : FACE),
                alignItems: letter ? 'flex-start' : 'center',
                padding: letter
                    ? `${u * 0.075}px ${u * 0.1}px`
                    : `0 ${u * 0.11}px`,
                fontSize: u * (letter ? 0.31 : word),
                maxWidth: '100%',
                textOverflow: 'ellipsis',
            }}
        >
            {children}
        </span>
    )
}
