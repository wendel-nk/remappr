// Pattern check: no GoF pattern (-) — rejected — presentational controls over
// the same view model and callbacks as RgbControls; no abstraction.
//
// The NovelKeys Lighting panel's controls: the effect list with a preview
// square for each (the first eight, then "Show all"), colour squares with a
// Custom option that opens a rainbow picker (hue across, saturation down),
// and labelled Brightness and Speed
// sliders. Same model and callbacks as RgbControls, so the demo simulation
// and a connected keyboard drive it alike.
import { useId, useRef, useState } from 'react'

import { Switch } from '@/features/sections/controls'
import {
    BUTTON_LINK,
    BUTTON_TEXT,
    FOCUS,
    LABEL,
} from '@/features/sections/styles'
import { cn } from '@/lib/cn'
import { effectLabel, effectOrder, effectSwatch } from './effectSwatch'
import type { RgbControlsProps } from './RgbControls'
import { UndoChangesButton } from './UndoChangesButton'

/** Effects listed before "Show all". */
const FIRST_EFFECTS = 8

/** The colour squares: NovelKeys blue and yellow, white, then the store's
 *  red, green and purple. Hue in degrees, saturation in %. */
const COLORS: { name: string; css: string; hue: number; sat: number }[] = [
    { name: 'NovelKeys blue', css: '#0099DB', hue: 198, sat: 100 },
    { name: 'NovelKeys yellow', css: '#FFBE00', hue: 45, sat: 100 },
    { name: 'White', css: '#FFFFFF', hue: 0, sat: 0 },
    { name: 'Red', css: '#FF4A33', hue: 7, sat: 100 },
    { name: 'Green', css: '#49A339', hue: 111, sat: 100 },
    { name: 'Purple', css: '#8A5CF6', hue: 258, sat: 100 },
]

/** The square for the current colour, if it's one of them (device values
 *  round-trip through 0–255, so allow a couple of degrees). */
function presetFor(
    hue: number,
    sat: number,
): (typeof COLORS)[number] | undefined {
    if (sat <= 5) return COLORS.find((c) => c.sat === 0)
    if (sat < 90) return undefined
    return COLORS.find((c) => {
        if (c.sat === 0) return false
        const d = Math.abs(c.hue - hue) % 360
        return Math.min(d, 360 - d) <= 2
    })
}

function NkSlider({
    label,
    value,
    onChange,
    suffix = '%',
    max = 100,
}: {
    label: string
    value: number
    onChange: (v: number) => void
    suffix?: string
    max?: number
}): JSX.Element {
    const id = useId()
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
                <label htmlFor={id} className={LABEL}>
                    {label}
                </label>
                <output htmlFor={id} className="text-[14px] font-bold">
                    {value}
                    {suffix}
                </output>
            </div>
            <input
                id={id}
                type="range"
                min={0}
                max={max}
                value={value}
                onChange={(e) => onChange(Number(e.currentTarget.value))}
                className="m-0 w-full cursor-pointer accent-foreground"
            />
        </div>
    )
}

/** Riley's rainbow picker (review #7): one field, hue across and saturation
 *  down (full colour at the top, white at the bottom), in place of the Hue
 *  and Saturation sliders. Drag or click to pick; arrow keys nudge it (Shift
 *  for bigger steps), so it works without a pointer too. */
function RainbowPicker({
    hue,
    saturation,
    onChange,
}: {
    hue: number
    saturation: number
    onChange: (v: { hue: number; saturation: number }) => void
}): JSX.Element {
    const ref = useRef<HTMLDivElement>(null)
    const pick = (x: number, y: number): void => {
        const r = ref.current?.getBoundingClientRect()
        if (!r || r.width === 0 || r.height === 0) return
        const fx = Math.min(1, Math.max(0, (x - r.left) / r.width))
        const fy = Math.min(1, Math.max(0, (y - r.top) / r.height))
        onChange({
            hue: Math.round(fx * 360),
            saturation: Math.round((1 - fy) * 100),
        })
    }
    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
        const step = e.shiftKey ? 10 : 2
        let h = hue
        let s = saturation
        if (e.key === 'ArrowLeft') h = (hue - step + 360) % 360
        else if (e.key === 'ArrowRight') h = (hue + step) % 360
        else if (e.key === 'ArrowUp') s = Math.min(100, saturation + step)
        else if (e.key === 'ArrowDown') s = Math.max(0, saturation - step)
        else return
        e.preventDefault()
        onChange({ hue: h, saturation: s })
    }
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
                <span className={LABEL}>Pick a color</span>
                <span
                    aria-hidden
                    className="size-5 border border-border"
                    style={{
                        background: `hsl(${hue} ${saturation}% ${100 - saturation / 2}%)`,
                    }}
                />
            </div>
            <div
                ref={ref}
                role="slider"
                tabIndex={0}
                aria-label="Color: hue across, saturation down"
                aria-valuemin={0}
                aria-valuemax={360}
                aria-valuenow={hue}
                aria-valuetext={`Hue ${hue} degrees, saturation ${saturation}%`}
                onKeyDown={onKeyDown}
                onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    pick(e.clientX, e.clientY)
                }}
                onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                        pick(e.clientX, e.clientY)
                }}
                className={cn(
                    'relative h-36 w-full cursor-crosshair touch-none select-none border border-border',
                    FOCUS,
                )}
                style={{
                    background:
                        'linear-gradient(to bottom, rgba(255,255,255,0), #fff), linear-gradient(to right, #f00 0%, #ff0 16.67%, #0f0 33.33%, #0ff 50%, #00f 66.67%, #f0f 83.33%, #f00 100%)',
                }}
            >
                <span
                    aria-hidden
                    className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
                    style={{
                        left: `${(hue / 360) * 100}%`,
                        top: `${100 - saturation}%`,
                    }}
                />
            </div>
        </div>
    )
}

export function NkRgbControls({
    model,
    onEffect,
    onChange,
    onUndo,
    canUndo,
    toggles,
    note,
}: RgbControlsProps): JSX.Element {
    const { effects, effectIndex, hasColor, hasSpeed } = model
    const effectsId = useId()
    const [showAll, setShowAll] = useState(false)
    const [custom, setCustom] = useState(false)

    // The first eight (the featured effects first), plus the active effect
    // when it's further down.
    const shown = effectOrder(effects).filter(
        (i, at) => showAll || at < FIRST_EFFECTS || i === effectIndex,
    )
    const preset = presetFor(model.hue, model.saturation)
    const customOpen = custom || !preset

    return (
        <div className="flex flex-col gap-[22px]">
            {note && (
                <p className="m-0 text-[13px] leading-5 text-muted-foreground">
                    {note}
                </p>
            )}

            {model.enabled !== undefined && (
                <Switch
                    checked={model.enabled}
                    onChange={(enabled) => onChange({ enabled })}
                >
                    Lighting on
                </Switch>
            )}

            <div className="flex flex-col gap-2">
                <div id={effectsId} className={LABEL}>
                    Effect
                </div>
                <div
                    role="group"
                    aria-labelledby={effectsId}
                    className="grid grid-cols-2 gap-2"
                >
                    {shown.map((i) => {
                        const on = i === effectIndex
                        return (
                            <button
                                key={`${effects[i]}-${i}`}
                                type="button"
                                aria-pressed={on}
                                onClick={() => onEffect(i)}
                                className={cn(
                                    'flex min-h-[52px] min-w-0 items-center gap-2.5 bg-card px-3 text-left text-[13px] font-semibold leading-4 transition-colors',
                                    on
                                        ? 'border-2 border-foreground'
                                        : 'border border-border hover:border-foreground',
                                    FOCUS,
                                )}
                            >
                                <span
                                    aria-hidden
                                    className="size-7 flex-none border border-border"
                                    style={{
                                        background: effectSwatch(
                                            effects[i],
                                            model.hue,
                                            model.saturation,
                                        ),
                                    }}
                                />
                                <span className="min-w-0">
                                    {effectLabel(effects[i])}
                                </span>
                            </button>
                        )
                    })}
                </div>
                {effects.length > FIRST_EFFECTS && (
                    <button
                        type="button"
                        aria-expanded={showAll}
                        onClick={() => setShowAll((v) => !v)}
                        className={cn(BUTTON_LINK, 'self-start')}
                    >
                        {showAll
                            ? 'Show fewer effects'
                            : `Show all ${effects.length} effects`}
                    </button>
                )}
            </div>

            {hasColor && (
                <div className="flex flex-col gap-2">
                    <div className={LABEL}>Color</div>
                    <div
                        role="group"
                        aria-label="Color"
                        className="flex flex-wrap gap-2"
                    >
                        {COLORS.map((c) => {
                            const on = !customOpen && preset === c
                            return (
                                <button
                                    key={c.name}
                                    type="button"
                                    aria-label={c.name}
                                    aria-pressed={on}
                                    onClick={() => {
                                        setCustom(false)
                                        // White keeps the hue: only the
                                        // saturation goes.
                                        onChange(
                                            c.sat === 0
                                                ? { saturation: 0 }
                                                : {
                                                      hue: c.hue,
                                                      saturation: c.sat,
                                                  },
                                        )
                                    }}
                                    className={cn(
                                        'size-11 border border-border p-0',
                                        FOCUS,
                                    )}
                                    style={{
                                        background: c.css,
                                        outline: on
                                            ? '2px solid var(--foreground)'
                                            : undefined,
                                        outlineOffset: 2,
                                    }}
                                />
                            )
                        })}
                        <button
                            type="button"
                            aria-label="Custom color"
                            aria-pressed={customOpen}
                            onClick={() => setCustom(true)}
                            className={cn(
                                'size-11 border border-border p-0',
                                FOCUS,
                            )}
                            style={{
                                background:
                                    'conic-gradient(#FF4A33, #FFBE00, #49A339, #0099DB, #8A5CF6, #FF4A33)',
                                outline: customOpen
                                    ? '2px solid var(--foreground)'
                                    : undefined,
                                outlineOffset: 2,
                            }}
                        />
                    </div>
                    {customOpen && (
                        <div className="mt-2">
                            <RainbowPicker
                                hue={model.hue}
                                saturation={model.saturation}
                                onChange={(v) => onChange(v)}
                            />
                        </div>
                    )}
                </div>
            )}

            <NkSlider
                label="Brightness"
                value={model.brightness}
                onChange={(v) => onChange({ brightness: v })}
            />
            {hasSpeed && (
                <NkSlider
                    label="Speed"
                    value={model.speed}
                    onChange={(v) => onChange({ speed: v })}
                />
            )}

            {toggles && (
                <div className="flex flex-col gap-3">
                    <Switch
                        checked={toggles.underglow}
                        onChange={(v) => toggles.onToggle({ underglow: v })}
                    >
                        RGB underglow
                    </Switch>
                    <Switch
                        checked={toggles.backlight}
                        onChange={(v) => toggles.onToggle({ backlight: v })}
                    >
                        Per-key backlight
                    </Switch>
                    <Switch
                        checked={toggles.perKey}
                        onChange={(v) => toggles.onToggle({ perKey: v })}
                    >
                        Per-key color
                    </Switch>
                </div>
            )}

            <UndoChangesButton
                onUndo={onUndo}
                canUndo={!!canUndo}
                className={cn(BUTTON_TEXT, 'self-start')}
            />
        </div>
    )
}
