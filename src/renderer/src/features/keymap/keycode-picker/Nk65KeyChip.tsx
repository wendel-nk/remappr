// Pattern check: no GoF pattern (-) — rejected — one presentational chip.
//
// A key in the NovelKeys key editor, drawn as a single NK65v2 cap: charcoal
// skirt and face, with the set's own printing where it prints this key and
// the catalog's label, set the same way, where it doesn't.
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip'
import { NK65_CAP } from '@/features/keymap/keyboard/nk65/nk65'
import { FOCUS } from '@/features/sections/styles'
import { cn } from '@/lib/cn'
import { Nk65Cap } from './Nk65Cap'

/** One key unit in px, and the word-legend size in U (the board prints
 *  0.17; a lone chip reads better a little larger). */
const U = 50
const WORD = 0.23

interface Nk65KeyChipProps {
    /** The catalog key's canonical id, which finds its stock printing. */
    entryId?: string
    value?: number
    label: string
    name?: string
    icon?: string
    aliases?: string[]
    notes?: string
    onSelect: (keyCode: number) => void
    onClickOverride?: () => void
    isSelected?: boolean
}

export function Nk65KeyChip({
    entryId,
    value,
    label,
    name,
    icon,
    aliases,
    notes,
    onSelect,
    onClickOverride,
    isSelected = false,
}: Nk65KeyChipProps): JSX.Element {
    const handleClick = (): void => {
        if (onClickOverride) {
            onClickOverride()
            return
        }
        if (value !== undefined) onSelect(value)
    }

    const aliasLine = aliases && aliases.length > 0 ? aliases.join(' · ') : null

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={name ?? label}
                    value={value}
                    data-base-key-value={value}
                    onClick={handleClick}
                    className={cn(
                        'inline-flex flex-none cursor-pointer transition-transform hover:-translate-y-px',
                        FOCUS,
                    )}
                    style={{
                        borderRadius: U * 0.08,
                        outline: isSelected
                            ? `3px solid ${NK65_CAP.select}`
                            : undefined,
                        outlineOffset: isSelected ? 2 : undefined,
                    }}
                >
                    <Nk65Cap
                        entryId={entryId}
                        value={value}
                        label={label}
                        icon={icon}
                        u={U}
                        word={WORD}
                    />
                </button>
            </TooltipTrigger>
            <TooltipContent>
                <div className="font-medium">{name ?? label}</div>
                {name && name !== label ? (
                    <div className="text-xs opacity-70">{label}</div>
                ) : null}
                {aliasLine ? (
                    <div className="mt-1 text-xs opacity-80">
                        Aliases: {aliasLine}
                    </div>
                ) : null}
                {notes ? (
                    <div className="mt-1 text-xs italic opacity-70">
                        {notes}
                    </div>
                ) : null}
            </TooltipContent>
        </Tooltip>
    )
}
