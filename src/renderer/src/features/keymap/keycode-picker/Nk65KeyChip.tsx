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
import type { PickerFace } from './pickerFaces'
import { DEFAULT_PICKER_U } from './useKeySizes'

/** The word-legend size in U (the board prints 0.17; a lone chip reads
 *  better a little larger). */
const WORD = 0.23

interface Nk65KeyChipProps {
    /** The catalog key's canonical id, which finds its stock printing. */
    entryId?: string
    value?: number
    label: string
    name?: string
    icon?: string
    /** The picker's own printing, where it isn't the cap's. */
    face?: PickerFace
    aliases?: string[]
    notes?: string
    onSelect: (keyCode: number) => void
    onClickOverride?: () => void
    isSelected?: boolean
    /** One key unit in px (the editor board's, see useKeySizes). */
    u?: number
    /** The key's size in key units, as on the keyboard. */
    w?: number
    h?: number
}

export function Nk65KeyChip({
    entryId,
    value,
    label,
    name,
    icon,
    face,
    aliases,
    notes,
    onSelect,
    onClickOverride,
    isSelected = false,
    u = DEFAULT_PICKER_U,
    w = 1,
    h = 1,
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
                        borderRadius: u * 0.08,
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
                        face={face}
                        u={u}
                        w={w}
                        h={h}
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
