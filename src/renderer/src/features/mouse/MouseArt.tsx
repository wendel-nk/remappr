// Pattern check: no GoF pattern (-) — rejected — presentational SVG over the
// artwork data and the button layout; no abstraction.
//
// The NK-M1 from above, in ink, with a round marker on each remappable input
// when `buttons` is given: pick one to edit it. A marker drawn with a blue
// ring is a button that no longer does what it did out of the box.
import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/cn'
import {
    BUTTON_GLYPH,
    LOGO_PATH,
    LOGO_TRANSFORM,
    MOUSE_VIEWBOX,
    OUTLINE_PATHS,
    OUTLINE_TRANSFORM,
} from './mouseOutline'
import type { MouseButton } from './nkm1/config.js'

interface MouseArtProps {
    className?: string
    logo?: boolean
    label?: string
    /** Markers for these inputs; leave out for the plain drawing. */
    buttons?: readonly MouseButton[]
    selected?: string | null
    changed?: ReadonlySet<string>
    onPick?: (id: string) => void
}

export function MouseArt({
    className,
    logo = true,
    label = 'NK-M1 mouse',
    buttons,
    selected,
    changed,
    onPick,
}: MouseArtProps): JSX.Element {
    const keyPick = (e: KeyboardEvent, id: string): void => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        onPick?.(id)
    }
    return (
        <svg
            viewBox={MOUSE_VIEWBOX}
            role={buttons ? 'group' : 'img'}
            aria-label={buttons ? 'Mouse buttons' : label}
            className={cn('block h-auto w-full', className)}
        >
            <g transform={OUTLINE_TRANSFORM} className="fill-foreground">
                {OUTLINE_PATHS.map((d, i) => (
                    <path key={i} d={d} />
                ))}
            </g>
            {logo && (
                <path
                    transform={LOGO_TRANSFORM}
                    d={LOGO_PATH}
                    className="fill-foreground"
                />
            )}
            {buttons?.map((b) => {
                const on = selected === b.id
                const moved = changed?.has(b.id)
                return (
                    <g
                        key={b.id}
                        role="button"
                        tabIndex={0}
                        aria-label={b.name}
                        aria-pressed={on}
                        onClick={(): void => onPick?.(b.id)}
                        onKeyDown={(e): void => keyPick(e, b.id)}
                        className="group cursor-pointer outline-none"
                    >
                        <circle
                            cx={b.x}
                            cy={b.y}
                            r={15}
                            strokeWidth={moved && !on ? 3 : 2}
                            className={cn(
                                'transition-[fill] duration-100',
                                on
                                    ? 'fill-primary stroke-primary'
                                    : moved
                                      ? 'fill-card stroke-primary group-hover:fill-[var(--nk-flag)]'
                                      : 'fill-card stroke-foreground group-hover:fill-[var(--nk-flag)]',
                                'group-focus-visible:stroke-ring group-focus-visible:[stroke-width:4]',
                            )}
                        />
                        <text
                            x={b.x}
                            y={b.y + 4.5}
                            textAnchor="middle"
                            className={cn(
                                'pointer-events-none text-[13px] font-bold',
                                on
                                    ? 'fill-primary-foreground'
                                    : 'fill-foreground group-hover:fill-[var(--nk-on-flag)]',
                            )}
                        >
                            {BUTTON_GLYPH[b.id] ?? '•'}
                        </text>
                    </g>
                )
            })}
        </svg>
    )
}
