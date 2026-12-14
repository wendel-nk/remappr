// Pattern check: no GoF pattern (-) — rejected — presentational swatch row;
// no abstraction.
//
// A DPI stage's status light colour: the mouse's light shows it while that
// stage is in use (the factory app has the same picker). Nine colours and a
// Custom square that opens the system colour picker.
import { useId } from 'react'

import { cn } from '@/lib/cn'
import { LABEL } from '@/features/sections/styles'

const LED_COLORS: readonly [string, number][] = [
    ['Red', 0xff0000],
    ['Orange', 0xff6000],
    ['Yellow', 0xffff00],
    ['Green', 0x00ff00],
    ['Cyan', 0x00ffff],
    ['Blue', 0x0000ff],
    ['Purple', 0x8000ff],
    ['Pink', 0xff00ff],
    ['White', 0xffffff],
]

const css = (rgb: number): string => `#${rgb.toString(16).padStart(6, '0')}`

const SWATCH =
    'relative size-[30px] shrink-0 cursor-pointer rounded-full border border-foreground/30 outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring'
const PICKED = 'shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--foreground)]'

export function LightColor({
    rgb,
    onPick,
}: {
    rgb: number
    onPick: (rgb: number) => void
}): JSX.Element {
    const labelId = useId()
    const preset = LED_COLORS.some(([, c]) => c === rgb)
    return (
        <div className="flex flex-col gap-2">
            <span id={labelId} className={LABEL}>
                Status light colour
            </span>
            <div
                role="radiogroup"
                aria-labelledby={labelId}
                className="flex flex-wrap items-center gap-2.5"
            >
                {LED_COLORS.map(([name, c]) => (
                    <button
                        key={name}
                        type="button"
                        role="radio"
                        aria-checked={c === rgb}
                        aria-label={name}
                        title={name}
                        onClick={(): void => onPick(c)}
                        className={cn(SWATCH, c === rgb && PICKED)}
                        style={{ background: css(c) }}
                    />
                ))}
                <label
                    title="Custom colour"
                    className={cn(SWATCH, 'overflow-hidden', !preset && PICKED)}
                    style={{
                        background: preset
                            ? 'conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)'
                            : css(rgb),
                    }}
                >
                    <input
                        type="color"
                        aria-label="Custom colour"
                        value={css(rgb)}
                        onChange={(e): void =>
                            onPick(parseInt(e.currentTarget.value.slice(1), 16))
                        }
                        className="absolute -inset-1 size-[calc(100%+8px)] cursor-pointer opacity-0"
                    />
                </label>
            </div>
            <span className="text-[13px] leading-5 text-muted-foreground">
                The light on the mouse shows this colour while this stage is in
                use.
            </span>
        </div>
    )
}
