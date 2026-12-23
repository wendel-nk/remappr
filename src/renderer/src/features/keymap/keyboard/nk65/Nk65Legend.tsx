// Pattern check: no GoF pattern (-) — rejected — presentational faces for the
// NK65v2 cap style's printed legends (the table lives in nk65.ts); rendering
// only, no abstraction warranted.
import type { CSSProperties, ReactNode } from 'react'
import {
    ICON_ONLY,
    type IconName,
    NK65_LEGEND_FONT,
    type Nk65Legend,
    ROW_ICON,
} from './nk65'

// Drawn after the caps' own printing: 24px grid, round stroke ends. Arrow heads
// and the page keys' arrows are filled.
const FILLED = { fill: 'currentColor', strokeWidth: 1 }
const ICON_PATHS: Record<IconName, ReactNode> = {
    esc: (
        <>
            <path d="M12.3 6.6A7 7 0 1 1 6.6 12.3" />
            <path d="M12 12 4.5 4.5" />
            <path d="M4.5 9V4.5H9" />
        </>
    ),
    tab: (
        <>
            <path d="M3 12h13" />
            <path d="m12 8 4 4-4 4" />
            <path d="M20.5 7v10" />
        </>
    ),
    caps: (
        <>
            <path d="M12 3.5 4.5 11h4v5h7v-5h4Z" />
            <path d="M8.5 20.5h7" />
        </>
    ),
    shift: <path d="M12 3 3.5 11.5H8V20h8v-8.5h4.5Z" />,
    bksp: (
        <>
            <path d="M8.5 5H21v14H8.5L2 12Z" />
            <path d="m11.5 9 5.5 6" />
            <path d="m17 9-5.5 6" />
        </>
    ),
    del: (
        <>
            <path d="M15.5 5H3v14h12.5L22 12Z" />
            <path d="m7 9 5.5 6" />
            <path d="m12.5 9-5.5 6" />
        </>
    ),
    enter: (
        <>
            <path d="M20 5v6a3 3 0 0 1-3 3H5" />
            <path d="m9 10-4 4 4 4" />
        </>
    ),
    pgup: (
        <>
            <path d="M6 2.5h8.5L19 7v14.5H6Z" />
            <path d="M12.5 8.5 8.6 13H11v5.5h3V13h2.4Z" {...FILLED} />
        </>
    ),
    pgdn: (
        <>
            <path d="M6 2.5h8.5L19 7v14.5H6Z" />
            <path d="M12.5 18.5 8.6 14H11V8.5h3V14h2.4Z" {...FILLED} />
        </>
    ),
    menu: (
        <>
            <path d="M4.5 4h15v16h-15Z" />
            <path d="M8 8.5h8" />
            <path d="M8 12h8" />
            <path d="M8 15.5h8" />
        </>
    ),
    up: (
        <>
            <path d="M12 20.5V10" />
            <path d="M12 3.5 7.6 10.2h8.8Z" {...FILLED} />
        </>
    ),
    down: (
        <>
            <path d="M12 3.5V14" />
            <path d="M12 20.5 7.6 13.8h8.8Z" {...FILLED} />
        </>
    ),
    left: (
        <>
            <path d="M20.5 12H10" />
            <path d="M3.5 12 10.2 7.6v8.8Z" {...FILLED} />
        </>
    ),
    right: (
        <>
            <path d="M3.5 12H14" />
            <path d="M20.5 12 13.8 7.6v8.8Z" {...FILLED} />
        </>
    ),
    ctrl: <path d="m5 15.5 7-7 7 7" />,
    super: (
        <>
            <path d="M9.5 5.5 12 3l2.5 2.5" />
            <path d="M18.5 9.5 21 12l-2.5 2.5" />
            <path d="M14.5 18.5 12 21l-2.5-2.5" />
            <path d="M5.5 14.5 3 12l2.5-2.5" />
        </>
    ),
    cmd: (
        <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
    ),
    alt: (
        <>
            <path d="M3 16h5l4-8h9" />
            <path d="M14 16h7" />
        </>
    ),
    volup: (
        <>
            <path d="M3 9h3.5L11 5v14l-4.5-4H3Z" />
            <path d="M15 12h6" />
            <path d="M18 9v6" />
        </>
    ),
    voldn: (
        <>
            <path d="M3 9h3.5L11 5v14l-4.5-4H3Z" />
            <path d="M15 12h6" />
        </>
    ),
    mute: (
        <>
            <path d="M3 9h3.5L11 5v14l-4.5-4H3Z" />
            <path d="m15.5 9.5 5 5" />
            <path d="m20.5 9.5-5 5" />
        </>
    ),
    // The media keys: one colour, the same stroke, heads filled like the
    // arrows (never the system's colour emoji).
    playpause: (
        <>
            <path d="M3 6v12l8.5-6Z" {...FILLED} />
            <path d="M15.5 6.5v11" />
            <path d="M20.5 6.5v11" />
        </>
    ),
    next: (
        <>
            <path d="M4.5 6v12l9-6Z" {...FILLED} />
            <path d="M18.5 6v12" />
        </>
    ),
    prev: (
        <>
            <path d="M19.5 6v12l-9-6Z" {...FILLED} />
            <path d="M5.5 6v12" />
        </>
    ),
    stop: <path d="M6 6h12v12H6Z" {...FILLED} />,
    ffwd: (
        <>
            <path d="M2.5 6.5v11l9-5.5Z" {...FILLED} />
            <path d="M12.5 6.5v11l9-5.5Z" {...FILLED} />
        </>
    ),
    rewind: (
        <>
            <path d="M21.5 6.5v11l-9-5.5Z" {...FILLED} />
            <path d="M11.5 6.5v11l-9-5.5Z" {...FILLED} />
        </>
    ),
    brup: (
        <>
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 2.5v2" />
            <path d="M12 19.5v2" />
            <path d="M2.5 12h2" />
            <path d="M19.5 12h2" />
            <path d="m5.3 5.3 1.4 1.4" />
            <path d="m17.3 17.3 1.4 1.4" />
            <path d="m5.3 18.7 1.4-1.4" />
            <path d="m17.3 6.7 1.4-1.4" />
        </>
    ),
    brdn: (
        <>
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 5h.01" />
            <path d="M12 19h.01" />
            <path d="M5 12h.01" />
            <path d="M19 12h.01" />
            <path d="M7 7h.01" />
            <path d="M17 17h.01" />
            <path d="M7 17h.01" />
            <path d="M17 7h.01" />
        </>
    ),
}

/** One of the caps' line icons, in the legend's colour. */
export function CapIcon({
    name,
    size,
}: {
    name: IconName
    size: number
}): JSX.Element {
    return (
        <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
                display: 'block',
                width: size,
                height: size,
                flex: 'none',
            }}
        >
            {ICON_PATHS[name]}
        </svg>
    )
}

const FACE: CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    fontFamily: NK65_LEGEND_FONT,
    fontWeight: 600,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
}

// The same face in the page's flow, sized by its legend: for single caps
// (the key editor's chips) rather than caps placed on the board.
const FLOW: CSSProperties = {
    position: 'relative',
    flex: '1 1 auto',
    minWidth: 0,
    display: 'flex',
    fontFamily: NK65_LEGEND_FONT,
    fontWeight: 600,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
}

/** One stock legend, filling the cap's top face. `u` is one key unit in px.
 *  `flow` sizes the face by its legend instead of filling a placed cap;
 *  `word` is the size of a word legend in U (the board prints 0.17). */
export function Nk65LegendFace({
    legend,
    u,
    flow = false,
    word = 0.17,
}: {
    legend: Nk65Legend
    u: number
    flow?: boolean
    word?: number
}): JSX.Element | null {
    const box = flow ? FLOW : FACE
    switch (legend.kind) {
        case 'alpha':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'flex-start',
                        padding: `${u * 0.065}px ${u * 0.085}px`,
                        fontSize: u * 0.3,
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
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        padding: `${u * 0.07}px ${u * 0.095}px ${u * 0.06}px`,
                        fontSize: u * 0.215,
                    }}
                >
                    <span>{legend.top}</span>
                    <span>{legend.bottom}</span>
                </span>
            )
        case 'row':
            return (
                <span
                    style={{
                        ...box,
                        alignItems: 'center',
                        gap: u * 0.06,
                        padding: `0 ${u * 0.09}px`,
                        fontSize: u * word,
                    }}
                >
                    <CapIcon
                        name={legend.icon}
                        size={u * (ROW_ICON[legend.icon] ?? 0.22)}
                    />
                    <span>{legend.word}</span>
                </span>
            )
        case 'stack':
            return (
                <span
                    style={{
                        ...box,
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        padding: `${u * 0.075}px ${u * 0.09}px ${u * 0.07}px`,
                        fontSize: u * word,
                    }}
                >
                    <CapIcon name={legend.icon} size={u * 0.2} />
                    <span>{legend.word}</span>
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
                        padding: `${u * 0.065}px ${u * 0.085}px ${u * 0.07}px`,
                        fontSize: u * 0.3,
                    }}
                >
                    <span>{legend.main}</span>
                    {legend.arrow ? (
                        <CapIcon name={legend.arrow} size={u * 0.17} />
                    ) : legend.sub ? (
                        <span style={{ fontSize: u * Math.min(word, 0.18) }}>
                            {legend.sub}
                        </span>
                    ) : null}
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
                    <CapIcon
                        name={legend.icon}
                        size={u * (ICON_ONLY[legend.icon] ?? 0.28)}
                    />
                </span>
            )
        case 'blank':
            return null
    }
}

/** Remappr's own legend (no stock printing for this key), set like the caps:
 *  one character large, anything longer at the modifier-word size. */
export function Nk65TextFace({
    children,
    length,
    u,
    flow = false,
    word = 0.17,
}: {
    children: ReactNode
    length: number
    u: number
    flow?: boolean
    word?: number
}): JSX.Element {
    return (
        <span
            style={{
                ...(flow ? FLOW : FACE),
                alignItems: 'flex-start',
                padding: `${u * 0.065}px ${u * 0.085}px`,
                fontSize: u * (length > 1 ? word : 0.3),
                maxWidth: '100%',
                textOverflow: 'ellipsis',
            }}
        >
            {children}
        </span>
    )
}
