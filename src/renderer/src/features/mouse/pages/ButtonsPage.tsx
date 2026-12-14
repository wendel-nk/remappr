// Pattern check: no GoF pattern (-) — rejected — page composition over the
// mouse store and assignButton; the editors keep their own draft state.
//
// Buttons: the seven inputs as a list, each with what it does now (blue when
// it differs from the factory setting). Opening one shows its editor: fixed
// actions, a keyboard key or shortcut, a macro, or off. The markers on the
// mouse drawing open the same editors.
import { useCallback, useEffect, useState } from 'react'

import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import {
    BUTTON_SECONDARY,
    BUTTON_TEXT,
    FOCUS,
    LABEL,
    PANEL,
} from '@/features/sections/styles'
import { BUTTON_GLYPH } from '../mouseOutline'
import { BUTTONS, type MouseButton } from '../nkm1/config.js'
import {
    ACTION_GROUPS,
    MACRO_MODES,
    describe as describeBytes,
    hidFromEvent,
    keyLabel,
    shortcutBytes,
} from '../nkm1/keys.js'
import {
    assignButton,
    defaultBytes,
    sameBytes,
    slotBytes,
} from '../mouseSession'
import { MacroEditor } from './MacroEditor'

const CHIP = cn(
    'inline-flex min-h-9 items-center border px-3 text-[13px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
    FOCUS,
)
const chipLook = (on: boolean): string =>
    on
        ? 'border-foreground bg-foreground text-background'
        : 'border-border bg-card text-foreground hover:border-primary hover:text-primary'

/** What a button does, in a few words. */
function assignmentLabel(bytes: readonly number[]): string {
    const d = describeBytes(bytes)
    if (d.kind === 'macro') {
        const mode = MACRO_MODES.find((m) => m.id === d.mode)
        return `Macro · ${(mode?.label ?? '').toLowerCase()}`
    }
    return d.label
}

function ButtonEditor({
    button,
    onClose,
}: {
    button: MouseButton
    onClose: () => void
}): JSX.Element {
    const matrix = useMouseStore((s) => s.matrices[s.profile])
    const cur = slotBytes(button, matrix)
    const d = describeBytes(cur)
    const [warning, setWarning] = useState('')
    const [listening, setListening] = useState(false)
    const [heard, setHeard] = useState<number[]>([])
    const [macroOpen, setMacroOpen] = useState(false)

    const assign = useCallback(
        async (
            bytes: readonly number[],
            macro?: { index: number; data: readonly number[] },
        ): Promise<boolean> => {
            const r = await assignButton(button, bytes, macro)
            setWarning(r.warning ?? '')
            return r.ok
        },
        [button],
    )

    // Shortcut capture: up to three keys, saved when they're all let go.
    useEffect(() => {
        if (!listening) return
        const keys = new Set<number>()
        const down = new Set<number>()
        const onDown = (e: KeyboardEvent): void => {
            e.preventDefault()
            e.stopPropagation()
            if (e.repeat) return
            const hid = hidFromEvent(e)
            if (hid === undefined) return
            if (keys.size < 3) keys.add(hid)
            down.add(hid)
            setHeard([...keys])
        }
        const onUp = (e: KeyboardEvent): void => {
            e.preventDefault()
            e.stopPropagation()
            const hid = hidFromEvent(e)
            if (hid !== undefined) down.delete(hid)
            if (down.size === 0 && keys.size) {
                setListening(false)
                void assign(shortcutBytes(keys))
            }
        }
        window.addEventListener('keydown', onDown, true)
        window.addEventListener('keyup', onUp, true)
        return () => {
            window.removeEventListener('keydown', onDown, true)
            window.removeEventListener('keyup', onUp, true)
        }
    }, [listening, assign])

    const keyText = listening
        ? heard.length
            ? heard.map(keyLabel).join(' + ')
            : 'Press a key or shortcut…'
        : d.kind === 'keys'
          ? d.label
          : 'Click, then press keys'

    return (
        <div
            id={`mouse-editor-${button.id}`}
            className="flex flex-col gap-5 border-t border-border bg-background/60 px-5 py-5"
        >
            {ACTION_GROUPS.map((g) => (
                <div key={g.name} className="flex flex-col gap-2">
                    <h3 className={LABEL}>{g.name}</h3>
                    <div className="flex flex-wrap gap-1.5">
                        {g.actions.map((a) => {
                            const on = sameBytes(a.bytes, cur)
                            return (
                                <button
                                    key={a.id}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={(): void => void assign(a.bytes)}
                                    className={cn(CHIP, chipLook(on))}
                                >
                                    {a.label}
                                </button>
                            )
                        })}
                    </div>
                    {g.name === 'Wireless' &&
                        d.kind === 'action' &&
                        d.id === 'pair' && (
                            <p className="m-0 max-w-[640px] text-[13px] leading-5 text-muted-foreground">
                                To pair: unplug the cable, slide the switch to
                                2.4G, unplug and replug the receiver, then press
                                this button. Once the mouse works through the
                                receiver, set this button back to its normal
                                action.
                            </p>
                        )}
                </div>
            ))}

            <div className="flex flex-col gap-2">
                <h3 className={LABEL}>Keyboard key or shortcut</h3>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        aria-live="polite"
                        onClick={(): void => {
                            setHeard([])
                            setMacroOpen(false)
                            setListening(!listening)
                        }}
                        className={cn(
                            'inline-flex min-h-11 min-w-[240px] items-center border-2 border-dashed px-4 text-[14px] font-semibold',
                            listening
                                ? 'border-solid border-primary text-primary'
                                : 'border-border text-foreground hover:border-foreground',
                            FOCUS,
                        )}
                    >
                        {keyText}
                    </button>
                    {listening && (
                        <button
                            type="button"
                            onClick={(): void => setListening(false)}
                            className={BUTTON_TEXT}
                        >
                            Cancel
                        </button>
                    )}
                </div>
                <p className="m-0 text-[13px] leading-5 text-muted-foreground">
                    Up to three keys, for example Ctrl + Shift + M.
                </p>
            </div>

            <div className="flex flex-col gap-2">
                <h3 className={LABEL}>Macro</h3>
                {macroOpen ? (
                    <MacroEditor
                        button={button}
                        onSave={assign}
                        onWarn={setWarning}
                        onClose={(): void => setMacroOpen(false)}
                    />
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            aria-pressed={d.kind === 'macro'}
                            onClick={(): void => {
                                setListening(false)
                                setMacroOpen(true)
                            }}
                            className={cn(CHIP, chipLook(d.kind === 'macro'))}
                        >
                            {d.kind === 'macro'
                                ? 'Edit macro'
                                : 'Create a macro'}
                        </button>
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <h3 className={LABEL}>Turn off</h3>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        aria-pressed={d.kind === 'disabled'}
                        onClick={(): void => void assign([0, 0, 0, 0])}
                        className={cn(CHIP, chipLook(d.kind === 'disabled'))}
                    >
                        Disable this button
                    </button>
                </div>
            </div>

            {d.kind === 'other' && (
                <p className="m-0 text-[13px] leading-5 text-muted-foreground">
                    Current setting: {d.label}. It was set by other software;
                    pick a new action to replace it.
                </p>
            )}
            {warning && (
                <p
                    role="alert"
                    className="m-0 border-l-4 border-destructive bg-destructive/10 px-3 py-2 text-[14px] font-semibold text-destructive"
                >
                    {warning}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <button
                    type="button"
                    disabled={sameBytes(cur, defaultBytes(button))}
                    onClick={(): void => void assign(defaultBytes(button))}
                    className={BUTTON_SECONDARY}
                >
                    Restore default
                </button>
                <button type="button" onClick={onClose} className={BUTTON_TEXT}>
                    Close
                </button>
            </div>
        </div>
    )
}

export function ButtonsPage(): JSX.Element | null {
    const matrix = useMouseStore((s) => s.matrices[s.profile])
    const open = useMouseStore((s) => s.openButton)
    const setOpen = (id: string | null): void =>
        useMouseStore.setState({ openButton: id })
    if (!matrix) return null

    return (
        <section aria-label="Buttons" className={PANEL}>
            <ul className="m-0 list-none p-0">
                {BUTTONS.map((b) => {
                    const isOpen = open === b.id
                    const bytes = slotBytes(b, matrix)
                    const changed = !sameBytes(bytes, defaultBytes(b))
                    return (
                        <li
                            key={b.id}
                            className="border-b border-border last:border-b-0"
                        >
                            <button
                                type="button"
                                aria-expanded={isOpen}
                                aria-controls={
                                    isOpen ? `mouse-editor-${b.id}` : undefined
                                }
                                onClick={(): void =>
                                    setOpen(isOpen ? null : b.id)
                                }
                                className={cn(
                                    'grid min-h-16 w-full grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-4 px-5 text-left transition-colors hover:bg-accent',
                                    isOpen && 'bg-accent',
                                    FOCUS,
                                )}
                            >
                                <span
                                    aria-hidden
                                    className={cn(
                                        'grid size-[34px] place-items-center border text-[13px] font-bold',
                                        isOpen
                                            ? 'border-foreground bg-foreground text-background'
                                            : 'border-foreground bg-card',
                                    )}
                                >
                                    {BUTTON_GLYPH[b.id] ?? '•'}
                                </span>
                                <span className="text-[15px] font-bold uppercase">
                                    {b.name}
                                </span>
                                <span
                                    className={cn(
                                        'text-right text-[15px]',
                                        changed
                                            ? 'font-bold text-primary'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {assignmentLabel(bytes)}
                                </span>
                            </button>
                            {isOpen && (
                                <ButtonEditor
                                    key={b.id}
                                    button={b}
                                    onClose={(): void => setOpen(null)}
                                />
                            )}
                        </li>
                    )
                })}
            </ul>
        </section>
    )
}
