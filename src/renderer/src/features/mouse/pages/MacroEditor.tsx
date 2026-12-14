// Pattern check: no GoF pattern (-) — rejected — a draft editor with local
// state; saving goes through the Buttons page's assign.
//
// A button's macro: record keys with their timing, add mouse clicks, adjust
// each wait, choose how it plays, then save. The meter shows how much of the
// mouse's 256-byte macro slot the steps use.
import {
    useEffect,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
} from 'react'

import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import {
    BUTTON_PRIMARY,
    BUTTON_SECONDARY,
    BUTTON_TEXT,
    FOCUS,
} from '@/features/sections/styles'
import type { MouseButton } from '../nkm1/config.js'
import {
    MACRO_MODES,
    MOUSE_BUTTON_LABEL,
    describe as describeBytes,
    hidFromEvent,
    keyLabel,
    macroBytes,
} from '../nkm1/keys.js'
import {
    MACRO_BYTES,
    encodeMacro,
    macroSize,
    type MacroEvent,
} from '../nkm1/protocol.js'
import { macroIndexFor, readMacro, slotBytes } from '../mouseSession'

const LIMIT = MACRO_BYTES - 4
const clampMs = (v: number): number => Math.max(1, Math.min(65535, v))
// The wait and Times fields keep what's typed until they're left (or Enter
// is pressed), as on the NK-M1 page. Applying every keystroke put 1 back
// into a field as soon as it was cleared, so "clear, then type 5" gave 15.
const commitNumber = (input: HTMLInputElement): number => {
    const v = clampMs(Number(input.value) || 1)
    input.value = String(v)
    return v
}
const blurOnEnter = (e: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') e.currentTarget.blur()
}
const stepLabel = (e: MacroEvent): string =>
    MOUSE_BUTTON_LABEL[e.code] ?? keyLabel(e.code)
const FIELD = cn(
    'h-9 border border-border bg-card px-2 text-[14px] font-semibold',
    FOCUS,
)

export function MacroEditor({
    button,
    onSave,
    onWarn,
    onClose,
}: {
    button: MouseButton
    onSave: (
        bytes: readonly number[],
        macro: { index: number; data: readonly number[] },
    ) => Promise<boolean>
    onWarn: (message: string) => void
    onClose: () => void
}): JSX.Element {
    const [cur] = useState(() => {
        const { matrices, profile } = useMouseStore.getState()
        return describeBytes(slotBytes(button, matrices[profile]))
    })
    const [events, setEvents] = useState<MacroEvent[]>([])
    const [repeat, setRepeat] = useState(1)
    const [mode, setMode] = useState(cur.kind === 'macro' ? cur.mode : 0)
    const [loading, setLoading] = useState(cur.kind === 'macro')
    const [recording, setRecording] = useState(false)
    const [saving, setSaving] = useState(false)

    // An existing macro is read back from the mouse first.
    useEffect(() => {
        if (cur.kind !== 'macro') return
        let cancelled = false
        void readMacro(cur.index).then((m) => {
            if (cancelled) return
            if (m) {
                setEvents(m.events.filter((e) => !e.move))
                setRepeat(Math.max(1, m.repeatCount))
            }
            setLoading(false)
        })
        return () => {
            cancelled = true
        }
    }, [cur])

    // Recording: every key press and release, with the time between them.
    useEffect(() => {
        if (!recording) return
        let last = 0
        const onKey = (e: KeyboardEvent): void => {
            e.preventDefault()
            e.stopPropagation()
            if (e.repeat) return
            const code = hidFromEvent(e)
            if (code === undefined) return
            const now = performance.now()
            const gap = last ? clampMs(Math.round(now - last)) : null
            last = now
            const down = e.type === 'keydown'
            setEvents((prev) => {
                const next = [...prev]
                if (next.length && gap !== null)
                    next[next.length - 1] = {
                        ...next[next.length - 1],
                        delay: gap,
                    }
                next.push({ code, down, delay: 20 })
                return next
            })
        }
        window.addEventListener('keydown', onKey, true)
        window.addEventListener('keyup', onKey, true)
        return () => {
            window.removeEventListener('keydown', onKey, true)
            window.removeEventListener('keyup', onKey, true)
        }
    }, [recording])

    if (loading)
        return (
            <p className="m-0 text-[13px] leading-5 text-muted-foreground">
                Reading the macro from the mouse…
            </p>
        )

    const size = macroSize(events)
    const full = size > LIMIT

    const save = async (): Promise<void> => {
        setRecording(false)
        let data: number[]
        let index: number
        try {
            data = encodeMacro(events, mode === 0 ? repeat : 1)
            index = macroIndexFor(button)
        } catch (err) {
            onWarn(err instanceof Error ? err.message : String(err))
            return
        }
        setSaving(true)
        const ok = await onSave(macroBytes(mode, index), { index, data })
        setSaving(false)
        if (ok) onClose()
    }

    return (
        <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={(): void => setRecording(!recording)}
                    className={BUTTON_SECONDARY}
                >
                    {recording ? (
                        <>
                            <span aria-hidden className="text-destructive">
                                ●
                            </span>
                            Stop recording
                        </>
                    ) : (
                        'Record keys'
                    )}
                </button>
                <select
                    aria-label="Add a mouse click"
                    value=""
                    onChange={(e): void => {
                        const code = Number(e.currentTarget.value)
                        if (!code) return
                        setEvents([
                            ...events,
                            { code, down: true, delay: 20 },
                            { code, down: false, delay: 20 },
                        ])
                    }}
                    className={FIELD}
                >
                    <option value="">Add a mouse click…</option>
                    {Object.entries(MOUSE_BUTTON_LABEL).map(([code, label]) => (
                        <option key={code} value={code}>
                            {label}
                        </option>
                    ))}
                </select>
                <button
                    type="button"
                    disabled={!events.length}
                    onClick={(): void => setEvents([])}
                    className={BUTTON_TEXT}
                >
                    Clear steps
                </button>
            </div>
            {recording && (
                <p
                    role="status"
                    className="m-0 text-[13px] leading-5 text-muted-foreground"
                >
                    Recording. Type the keys you want, with the timing you want,
                    then stop.
                </p>
            )}

            <ol
                aria-label="Macro steps"
                className="m-0 max-h-[300px] list-none overflow-auto border border-border bg-card p-0"
            >
                {events.length === 0 && (
                    <li className="px-4 py-4 text-[14px] text-muted-foreground">
                        No steps yet. Record keys or add a mouse click.
                    </li>
                )}
                {events.map((e, i) => (
                    <li
                        key={i}
                        className="grid grid-cols-[22px_minmax(0,1fr)_96px_32px] items-center gap-2.5 border-b border-border px-2.5 py-1.5 text-[14px] last:border-b-0"
                    >
                        <span
                            title={e.down ? 'Press' : 'Release'}
                            className="text-center font-bold text-muted-foreground"
                        >
                            {e.down ? '↓' : '↑'}
                        </span>
                        <span>
                            {e.down ? 'Press' : 'Release'} {stepLabel(e)}
                        </span>
                        <input
                            // Remounts when the step's wait changes, as
                            // the field only saves when it's left.
                            key={e.delay}
                            type="number"
                            min={1}
                            max={65535}
                            defaultValue={e.delay}
                            aria-label={`Wait after step ${i + 1}, in milliseconds`}
                            title="Wait before the next step (ms)"
                            onBlur={(ev): void => {
                                const delay = commitNumber(ev.currentTarget)
                                if (delay !== e.delay)
                                    setEvents(
                                        events.map((x, j) =>
                                            j === i ? { ...x, delay } : x,
                                        ),
                                    )
                            }}
                            onKeyDown={blurOnEnter}
                            className={cn(FIELD, 'h-8 w-full text-right')}
                        />
                        <button
                            type="button"
                            aria-label={`Remove step ${i + 1}`}
                            onClick={(): void =>
                                setEvents(events.filter((_, j) => j !== i))
                            }
                            className={cn(
                                'grid size-8 place-items-center text-[18px] text-muted-foreground hover:text-destructive',
                                FOCUS,
                            )}
                        >
                            ×
                        </button>
                    </li>
                ))}
            </ol>

            <div className="flex flex-wrap items-center gap-4 text-[14px]">
                <select
                    aria-label="How the macro plays"
                    value={mode}
                    onChange={(e): void =>
                        setMode(Number(e.currentTarget.value))
                    }
                    className={FIELD}
                >
                    {MACRO_MODES.map((m) => (
                        <option key={m.id} value={m.id}>
                            {m.label}
                        </option>
                    ))}
                </select>
                {mode === 0 && (
                    <label className="inline-flex items-center gap-2 font-semibold">
                        Times
                        <input
                            key={repeat}
                            type="number"
                            min={1}
                            max={65535}
                            defaultValue={repeat}
                            onBlur={(e): void =>
                                setRepeat(commitNumber(e.currentTarget))
                            }
                            onKeyDown={blurOnEnter}
                            className={cn(FIELD, 'w-[88px] text-right')}
                        />
                    </label>
                )}
                <span
                    className={cn(
                        'text-[13px]',
                        full
                            ? 'font-semibold text-destructive'
                            : 'text-muted-foreground',
                    )}
                >
                    {Math.round((size / LIMIT) * 100)}% of macro memory
                </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    disabled={!events.length || full || saving}
                    onClick={(): void => void save()}
                    className={BUTTON_PRIMARY}
                >
                    Save macro
                </button>
                <button
                    type="button"
                    onClick={(): void => {
                        setRecording(false)
                        onClose()
                    }}
                    className={BUTTON_TEXT}
                >
                    Cancel
                </button>
            </div>
        </div>
    )
}
