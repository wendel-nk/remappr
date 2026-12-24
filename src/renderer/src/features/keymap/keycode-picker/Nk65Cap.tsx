// Pattern check: no GoF pattern (-) — rejected — presentational keycap span,
// shared by the picker's chips and the advanced-key editors; no abstraction.
//
// One NK65v2 cap, drawn the way the board draws it: charcoal skirt and face,
// with the set's own printing where it prints this key and the catalog's
// label, set the same way, where it doesn't. With a Classic TKL connected it's
// one of that board's caps instead (ClassicCap). Only the look: the caller
// wraps it in whatever control it needs.
import type { CSSProperties } from 'react'

import { LegendGlyph } from '@/features/keymap/keyboard/LegendGlyph'
import {
    NK65_CAP,
    type Nk65Legend,
    nk65LegendForEntry,
} from '@/features/keymap/keyboard/nk65/nk65'
import {
    Nk65LegendFace,
    Nk65TextFace,
} from '@/features/keymap/keyboard/nk65/Nk65Legend'
import { useNkBoard } from '@/features/keymap/keyboard/useNkBoard'
import { cn } from '@/lib/cn'
import { ClassicCap } from './ClassicCap'
import type { PickerFace } from './pickerFaces'

export interface Nk65CapProps {
    /** The catalog key's canonical id, which finds its stock printing. */
    entryId?: string
    /** The key's value (the picker's codec value): a chord is never printed
     *  as its base key. */
    value?: number
    label: string
    icon?: string
    /** The picker's own printing for the key, in place of the set's. */
    face?: PickerFace
    /** One key unit, in px. */
    u?: number
    /** The key's size in key units (U), as on the keyboard: a wide key
     *  (Space, Shift…) is drawn that wide, a tall one (keypad +) that tall.
     *  A longer label can still widen a cap past its width. */
    w?: number
    h?: number
    /** Word-legend size in U (the board prints 0.17; a lone cap reads
     *  better a little larger). */
    word?: number
    className?: string
    style?: CSSProperties
}

export function Nk65Cap(props: Nk65CapProps): JSX.Element {
    const board = useNkBoard()
    if (board === 'classicTkl') return <ClassicCap {...props} />
    const {
        entryId,
        value,
        label,
        icon,
        face,
        u = 50,
        w = 1,
        h = 1,
        word = 0.23,
        className,
        style,
    } = props
    // The set leaves only Space blank; its cap says so in words.
    const stock: Nk65Legend | undefined = !face
        ? nk65LegendForEntry(entryId, value)
        : face.icon
          ? { kind: 'stack', icon: face.icon, word: face.word }
          : undefined
    const printed = stock && stock.kind !== 'blank' ? stock : undefined
    const text = stock?.kind === 'blank' ? 'Space' : (face?.word ?? label)

    return (
        <span
            aria-hidden
            className={cn('inline-flex flex-none', className)}
            style={{
                height: u * h,
                minWidth: u * w,
                boxSizing: 'border-box',
                padding: `${u * 0.05}px ${u * 0.11}px ${u * 0.17}px`,
                borderRadius: u * 0.08,
                background: NK65_CAP.skirt,
                color: NK65_CAP.legend,
                ...style,
            }}
        >
            <span
                className="relative flex min-w-0 flex-auto"
                style={{ borderRadius: u * 0.06, background: NK65_CAP.face }}
            >
                {printed ? (
                    <Nk65LegendFace legend={printed} u={u} flow word={word} />
                ) : (
                    <Nk65TextFace
                        length={icon ? 2 : text.length}
                        u={u}
                        flow
                        word={word}
                    >
                        {icon ? (
                            <span className="inline-flex items-center gap-1">
                                <LegendGlyph
                                    id={icon}
                                    className="size-3.5 shrink-0"
                                />
                                {text}
                            </span>
                        ) : (
                            text
                        )}
                    </Nk65TextFace>
                )}
            </span>
        </span>
    )
}

/** An empty key slot, the size of a cap: a dashed outline. */
export function Nk65EmptyCap({
    u = 50,
    children,
}: {
    u?: number
    children?: string
}): JSX.Element {
    return (
        <span
            aria-hidden
            className="inline-flex flex-none items-center justify-center border-2 border-dashed border-border text-[11px] font-bold uppercase text-muted-foreground"
            style={{ height: u, minWidth: u, borderRadius: u * 0.08 }}
        >
            {children}
        </span>
    )
}
