// Pattern check: no GoF pattern (-) — rejected — page composition over the
// mouse store and the DPI actions in mouseSession; no abstraction.
//
// DPI: the open stage's value in big type, the six stages as a ladder (bar
// height follows the DPI, the cap is the stage's light colour, the yellow
// mark is the stage in use), then that stage's sensitivity, light colour
// and on/off. Polling rate below. Edits go to the mouse after a short pause.
import { useId, type KeyboardEvent } from 'react'

import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import { Segmented } from '@/features/sections/controls'
import {
    BUTTON_SECONDARY,
    BUTTON_TEXT,
    FOCUS,
    LABEL,
    PANEL,
} from '@/features/sections/styles'
import { DEVICE } from '../nkm1/config.js'
import {
    dpiToPos,
    makeStageCurrent,
    posToDpi,
    selectStage,
    setPollingRate,
    setStageColor,
    setStageDpi,
    setStageSplit,
    snapDpi,
    toggleStage,
} from '../mouseSession'
import { LightColor } from './LightColor'

const dpiLabel = (x: number, y: number): string =>
    x === 0
        ? 'Off'
        : x === y
          ? x.toLocaleString()
          : `${x.toLocaleString()}/${y.toLocaleString()}`

function StageLadder(): JSX.Element | null {
    const dpi = useMouseStore((s) => s.dpi)
    const sel = useMouseStore((s) => s.sel)
    if (!dpi) return null
    const n = DEVICE.dpi.stages
    const move = (e: KeyboardEvent<HTMLButtonElement>): void => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
            e.key
        ]
        if (!d) return
        e.preventDefault()
        const next = (sel + d + n) % n
        selectStage(next)
        e.currentTarget.parentElement
            ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
            [next]?.focus()
    }
    return (
        <div
            role="radiogroup"
            aria-label="DPI stages"
            className="grid h-[180px] grid-cols-6 items-end gap-2 pb-3.5"
        >
            {dpi.stages.slice(0, n).map((s, i) => {
                const off = s.x === 0
                const inUse = i === dpi.current
                const open = i === sel
                const pct = off ? 0 : 8 + 92 * Math.sqrt(s.x / DEVICE.dpi.max)
                const label = dpiLabel(s.x, s.y)
                return (
                    <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={open}
                        tabIndex={open ? 0 : -1}
                        aria-label={`Stage ${i + 1}: ${off ? 'off' : `${label} DPI`}${inUse ? ', in use' : ''}`}
                        onClick={(): void => selectStage(i)}
                        onKeyDown={move}
                        className={cn(
                            'group relative flex h-full flex-col items-stretch justify-end gap-2',
                            FOCUS,
                        )}
                    >
                        <span
                            className={cn(
                                'block min-h-1.5 transition-[height,background-color] duration-150',
                                off
                                    ? 'h-10 border-2 border-b-0 border-dashed border-border bg-transparent'
                                    : open
                                      ? 'bg-primary'
                                      : 'bg-border group-hover:bg-[color-mix(in_oklab,var(--primary)_40%,var(--border))]',
                            )}
                            style={
                                off
                                    ? undefined
                                    : {
                                          height: `${pct}%`,
                                          boxShadow: `inset 0 5px 0 #${s.rgb.toString(16).padStart(6, '0')}`,
                                      }
                            }
                        />
                        <span
                            className={cn(
                                'text-center text-[13px] font-bold tabular-nums',
                                open
                                    ? 'text-foreground'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {label}
                        </span>
                        {inUse && (
                            <span
                                aria-hidden
                                className="absolute -bottom-3.5 left-1/2 size-2 -translate-x-1/2 bg-[var(--nk-flag)] shadow-[0_0_0_1px_var(--foreground)]"
                            />
                        )}
                    </button>
                )
            })}
        </div>
    )
}

function DpiField({
    label,
    value,
    disabled,
    onChange,
}: {
    label: string
    value: number
    disabled: boolean
    onChange: (dpi: number) => void
}): JSX.Element {
    const id = useId()
    const { min, max, step } = DEVICE.dpi
    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={id} className={LABEL}>
                {label}
            </label>
            <div className="flex items-center gap-3">
                <input
                    id={id}
                    type="range"
                    min={0}
                    max={1000}
                    step={1}
                    value={dpiToPos(value || min)}
                    disabled={disabled}
                    onChange={(e): void =>
                        onChange(posToDpi(Number(e.currentTarget.value)))
                    }
                    className="m-0 min-w-0 flex-1 cursor-pointer accent-foreground disabled:cursor-default"
                />
                <input
                    // Remounts when the stored value changes, so typing
                    // isn't overwritten until the field is left.
                    key={value}
                    type="number"
                    inputMode="numeric"
                    aria-label={`${label}, DPI`}
                    min={min}
                    max={max}
                    step={step}
                    defaultValue={value || ''}
                    disabled={disabled}
                    onBlur={(e): void => {
                        // The mouse keeps DPI in steps: show the value it
                        // keeps, not the one typed.
                        const v = snapDpi(Number(e.currentTarget.value) || min)
                        e.currentTarget.value = String(v)
                        if (v !== value) onChange(v)
                    }}
                    onKeyDown={(e): void => {
                        if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    className={cn(
                        'h-10 w-[104px] border border-border bg-card px-2.5 text-right text-[15px] font-bold tabular-nums disabled:opacity-50',
                        FOCUS,
                    )}
                />
            </div>
        </div>
    )
}

export function DpiPage(): JSX.Element | null {
    const dpi = useMouseStore((s) => s.dpi)
    const sel = useMouseStore((s) => s.sel)
    const split = useMouseStore((s) => s.split)
    const params = useMouseStore((s) => s.params)
    const splitId = useId()
    if (!dpi || !params) return null

    const n = DEVICE.dpi.stages
    const s = dpi.stages[sel]
    const off = s.x === 0
    const inUse = sel === dpi.current
    const apart = !off && (s.x !== s.y || split.includes(sel))
    const rates = DEVICE.pollingRates.map((hz) => ({
        value: String(hz),
        label: hz >= 1000 ? `${hz / 1000}K` : String(hz),
    }))

    return (
        <>
            <section
                aria-label="DPI stages"
                className={cn(PANEL, 'flex flex-col gap-6 px-6 py-[22px]')}
            >
                <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
                    <output className="text-[clamp(64px,7vw,104px)] font-bold leading-[.9] tracking-[-.03em] tabular-nums">
                        {off ? 'Off' : s.x.toLocaleString()}
                    </output>
                    {!off && (
                        <span className="text-[22px] font-bold text-muted-foreground">
                            DPI
                        </span>
                    )}
                    <span className={cn(LABEL, 'mt-3 basis-full text-[13px]')}>
                        Stage {sel + 1} of {n}
                        {inUse ? ', in use now' : ''}
                        {apart ? ` · vertical ${s.y.toLocaleString()}` : ''}
                    </span>
                </div>

                <StageLadder />

                <div className="flex flex-col gap-[18px] border border-border bg-background/60 p-5">
                    <DpiField
                        label={apart ? 'Horizontal sensitivity' : 'Sensitivity'}
                        value={s.x}
                        disabled={off}
                        onChange={(v): void => setStageDpi('x', v)}
                    />
                    {apart && (
                        <DpiField
                            label="Vertical sensitivity"
                            value={s.y}
                            disabled={off}
                            onChange={(v): void => setStageDpi('y', v)}
                        />
                    )}
                    <LightColor rgb={s.rgb} onPick={setStageColor} />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <label
                            htmlFor={splitId}
                            className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-[14px] font-semibold"
                        >
                            <input
                                id={splitId}
                                type="checkbox"
                                checked={apart}
                                disabled={off}
                                onChange={(e): void =>
                                    setStageSplit(e.currentTarget.checked)
                                }
                                className="size-4 accent-foreground"
                            />
                            Set horizontal and vertical separately
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={off || inUse}
                                onClick={makeStageCurrent}
                                className={BUTTON_SECONDARY}
                            >
                                {inUse ? 'In use now' : 'Use this stage now'}
                            </button>
                            <button
                                type="button"
                                disabled={!off && inUse}
                                title={
                                    !off && inUse
                                        ? 'Switch to another stage first'
                                        : undefined
                                }
                                onClick={toggleStage}
                                className={BUTTON_TEXT}
                            >
                                {off
                                    ? 'Turn on this stage'
                                    : 'Turn off this stage'}
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            <section
                aria-labelledby="mouse-rate-title"
                className={cn(PANEL, 'flex flex-col gap-2.5 px-6 py-[22px]')}
            >
                <h2
                    id="mouse-rate-title"
                    className="m-0 text-[20px] font-bold uppercase leading-[26px]"
                >
                    Polling rate
                </h2>
                <p className="m-0 max-w-[640px] text-[15px] leading-[22px] text-muted-foreground">
                    How often the mouse reports its position, in Hz. Higher is
                    smoother but uses more CPU; 8000 Hz needs a fast USB port.
                </p>
                <div className="mt-1.5">
                    <Segmented
                        label="Polling rate"
                        options={rates}
                        value={String(params.pollingRate)}
                        onChange={(v): void => void setPollingRate(Number(v))}
                    />
                </div>
            </section>
        </>
    )
}
