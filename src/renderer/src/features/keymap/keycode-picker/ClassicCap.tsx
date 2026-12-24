// Pattern check: no GoF pattern (-) — rejected — presentational keycap span,
// the Classic TKL twin of Nk65Cap; no abstraction.
//
// One Classic TKL cap, drawn the way the board draws it: cream, or greige for
// the keys the set makes greige, with the set's own printing where it prints
// this key and the catalog's label, set the same way, where it doesn't. Only
// the look: the caller wraps it in whatever control it needs.
import { LegendGlyph } from '@/features/keymap/keyboard/LegendGlyph'
import {
    CLASSIC_CAP,
    type ClassicLegend,
    classicLegendFor,
    classicUsageForEntry,
    isClassicGreigeUsage,
} from '@/features/keymap/keyboard/classicTkl/classicTkl'
import {
    ClassicLegendFace,
    ClassicTextFace,
} from '@/features/keymap/keyboard/classicTkl/ClassicLegend'
import { cn } from '@/lib/cn'
import type { Nk65CapProps } from './Nk65Cap'

export function ClassicCap({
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
}: Nk65CapProps): JSX.Element {
    const usage = classicUsageForEntry(entryId, value)
    // The set leaves only Space blank; its cap says so in words. It already
    // prints words where the NK65v2 has icons (Esc, Delete, PgUp), so of the
    // picker's own printing it takes the modifiers' names, and the names of
    // keys it has no cap for.
    const stock: ClassicLegend | undefined = face?.icon
        ? { kind: 'word', word: face.word }
        : classicLegendFor(usage)
    const printed = stock && stock.kind !== 'blank' ? stock : undefined
    const text = stock?.kind === 'blank' ? 'Space' : (face?.word ?? label)
    const greige = isClassicGreigeUsage(usage)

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
                background: greige
                    ? CLASSIC_CAP.greigeSkirt
                    : CLASSIC_CAP.skirt,
                color: CLASSIC_CAP.legend,
                ...style,
            }}
        >
            <span
                className="relative flex min-w-0 flex-auto"
                style={{
                    borderRadius: u * 0.06,
                    background: greige
                        ? CLASSIC_CAP.greigeFace
                        : CLASSIC_CAP.face,
                }}
            >
                {printed ? (
                    <ClassicLegendFace
                        legend={printed}
                        u={u}
                        flow
                        word={word}
                    />
                ) : (
                    <ClassicTextFace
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
                    </ClassicTextFace>
                )}
            </span>
        </span>
    )
}
