// Pattern check: no GoF pattern (-) — rejected — page section over the
// firmware's combo slots (read all, write one); presentational rows.
//
// Combos, as the NovelKeys design lists them: every combo on the keyboard as a
// row of keycaps (the keys pressed together, then what they send) with Edit and
// Delete. New combo fills the first free slot. The selected combo's keys are
// picked out on a small board beside the list.
//
// Vial keeps combos in a fixed number of slots; a slot with no keys is free.
// Combos apply on every layer, and how close together the keys must be pressed
// is one setting for all of them (Timing & defaults), so a row shows only keys.
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import type { ComboEntry, KeyboardService } from '@firmware'
import { KeyPickerLookContext } from '@/features/actions/keyPickerLook'
import { KeycodeField } from '@/features/dynamic/_shared/KeycodeField'
import {
    keycodeInfo,
    rawToPacked,
    type KeycodeInfo,
} from '@/features/dynamic/_shared/keycodes'
import { Nk65Cap, Nk65EmptyCap } from '@/features/keymap/keycode-picker/Nk65Cap'
import { cn } from '@/lib/cn'
import useConnectionStore from '@/stores/connectionStore'
import {
    BUTTON_PRIMARY,
    BUTTON_SECONDARY,
    BUTTON_TEXT,
    BUTTON_TEXT_DANGER,
    LABEL,
    PAGE_LEDE,
    PAGE_TITLE,
    PANEL,
} from '../styles'
import { MiniBoard } from '../MiniBoard'

const U = 46
const EMPTY: ComboEntry = { keys: [0, 0, 0, 0], output: 0 }

const isSet = (e: ComboEntry | null | undefined): e is ComboEntry =>
    !!e && e.keys.some((k) => k !== 0)

/** The firmware reads a combo's keys up to the first empty one. */
const packed = (e: ComboEntry): ComboEntry => {
    const keys = e.keys.filter((k) => k !== 0)
    while (keys.length < 4) keys.push(0)
    return { keys: keys as ComboEntry['keys'], output: e.output }
}

/** "J, K and L" */
const listOf = (words: string[]): string =>
    words.length < 2
        ? (words[0] ?? '')
        : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`

function Cap({ info }: { info: KeycodeInfo | null }): JSX.Element {
    return info ? (
        <Nk65Cap
            entryId={info.entry?.id}
            value={info.value}
            label={info.label}
            icon={info.entry?.icon}
            u={U}
            word={0.25}
        />
    ) : (
        <Nk65EmptyCap u={U}>None</Nk65EmptyCap>
    )
}

interface Editing {
    idx: number
    draft: ComboEntry
}

export function CombosList({
    service,
    count,
    title,
    lede,
    onOpenTiming,
    onChanged,
}: {
    service: KeyboardService
    /** Combo slots on the keyboard. */
    count: number
    title: string
    lede: string
    /** Open Timing & defaults (where the combo window is set). */
    onOpenTiming?: () => void
    /** After a combo is saved or deleted. */
    onChanged?: () => void
}): JSX.Element {
    const codec = useConnectionStore((s) => s.service?.codec)
    const [slots, setSlots] = useState<ComboEntry[] | null>(null)
    const [selected, setSelected] = useState<number | null>(null)
    const [editing, setEditing] = useState<Editing | null>(null)
    const [busy, setBusy] = useState(false)

    // Read every slot once (the firmware answers one at a time).
    useEffect(() => {
        const api = service.dynamic
        if (!api) return
        let cancelled = false
        void (async (): Promise<void> => {
            const list: ComboEntry[] = []
            try {
                for (let i = 0; i < count; i++) list.push(await api.getCombo(i))
            } catch (error) {
                console.error(error)
                if (!cancelled) toast.error('Failed to load combos')
            }
            while (list.length < count) list.push(EMPTY)
            if (!cancelled) setSlots(list)
        })()
        return (): void => {
            cancelled = true
        }
    }, [service, count])

    const info = useCallback(
        (raw: number): KeycodeInfo | null => keycodeInfo(raw, codec),
        [codec],
    )
    const rows = useMemo(
        () =>
            (slots ?? [])
                .map((entry, idx) => ({ entry, idx }))
                .filter(({ entry }) => isSet(entry)),
        [slots],
    )
    const free = slots ? slots.findIndex((e) => !isSet(e)) : -1
    // The board shows the combo being edited (as its keys are picked), or
    // the one picked from the list, or the first.
    const shown = useMemo(
        () =>
            editing
                ? { idx: editing.idx, entry: editing.draft }
                : (rows.find((r) => r.idx === selected) ?? rows[0]),
        [editing, rows, selected],
    )

    const write = async (idx: number, entry: ComboEntry): Promise<boolean> => {
        const api = service.dynamic
        if (!api) return false
        setBusy(true)
        try {
            await api.setCombo(idx, entry)
            setSlots((s) => s && s.map((e, i) => (i === idx ? entry : e)))
            onChanged?.()
            return true
        } catch (error) {
            console.error(error)
            toast.error('Failed to save combo')
            return false
        } finally {
            setBusy(false)
        }
    }

    const save = async (): Promise<void> => {
        if (!editing) return
        const entry = packed(editing.draft)
        if (await write(editing.idx, entry)) {
            setSelected(editing.idx)
            setEditing(null)
            toast.success('Combo saved')
        }
    }

    const remove = async (idx: number): Promise<void> => {
        const before = slots?.[idx]
        if (!before || !(await write(idx, EMPTY))) return
        if (selected === idx) setSelected(null)
        toast.success('Combo deleted', {
            action: {
                label: 'Undo',
                onClick: (): void => void write(idx, before),
            },
        })
    }

    const editor = (e: Editing): JSX.Element => {
        const setKey = (j: number, v: number): void => {
            const keys = [...e.draft.keys] as ComboEntry['keys']
            keys[j] = v
            setEditing({ ...e, draft: { ...e.draft, keys } })
        }
        const keyCount = e.draft.keys.filter((k) => k !== 0).length
        const ready = keyCount >= 2 && e.draft.output !== 0
        return (
            <li
                key={`edit-${e.idx}`}
                aria-label={isSet(slots?.[e.idx]) ? 'Edit combo' : 'New combo'}
                className="flex flex-col gap-4 border-b border-border px-5 py-4 shadow-[inset_0_0_0_2px_var(--foreground)]"
            >
                <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                    <div className="flex flex-col gap-2">
                        <span className={LABEL}>Keys pressed together</span>
                        <div className="flex flex-wrap items-center gap-2">
                            {e.draft.keys.map((k, j) => (
                                <Fragment key={j}>
                                    {j > 0 && (
                                        <span
                                            aria-hidden
                                            className="font-bold text-muted-foreground"
                                        >
                                            +
                                        </span>
                                    )}
                                    <KeycodeField
                                        label={`Key ${j + 1}`}
                                        value={k}
                                        onChange={(v) => setKey(j, v)}
                                    />
                                </Fragment>
                            ))}
                        </div>
                    </div>
                    <ArrowRight aria-hidden className="mb-3 size-5" />
                    <div className="flex flex-col gap-2">
                        <span className={LABEL}>Sends</span>
                        <KeycodeField
                            label="Sends"
                            value={e.draft.output}
                            onChange={(v) =>
                                setEditing({
                                    ...e,
                                    draft: { ...e.draft, output: v },
                                })
                            }
                        />
                    </div>
                </div>
                <p className="m-0 text-[13px] leading-5 text-muted-foreground">
                    Choose two to four keys, then the key they send together.
                </p>
                <div className="flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        disabled={!ready || busy}
                        onClick={(): void => void save()}
                        className={BUTTON_PRIMARY}
                    >
                        Save combo
                    </button>
                    <button
                        type="button"
                        onClick={(): void => setEditing(null)}
                        className={BUTTON_SECONDARY}
                    >
                        Cancel
                    </button>
                </div>
            </li>
        )
    }

    const shownKeys = shown ? shown.entry.keys.filter((k) => k !== 0) : []
    const shownInfo =
        shown && shownKeys.length > 0
            ? { keys: shownKeys.map(info), output: info(shown.entry.output) }
            : null
    const pickedUsages = useMemo(
        () =>
            new Set(
                (shown?.entry.keys ?? [])
                    .filter((k) => k !== 0)
                    .map((k) => rawToPacked(k)),
            ),
        [shown],
    )
    const picked = useCallback(
        (usage: number): boolean => pickedUsages.has(usage),
        [pickedUsages],
    )

    return (
        <KeyPickerLookContext.Provider value="nk">
            <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                    <div>
                        <h2 className={PAGE_TITLE}>{title}</h2>
                        <p className={PAGE_LEDE}>{lede}</p>
                    </div>
                    <button
                        type="button"
                        disabled={!slots || free < 0 || !!editing || busy}
                        title={
                            slots && free < 0
                                ? `All ${count} combo slots are in use`
                                : undefined
                        }
                        onClick={(): void =>
                            setEditing({ idx: free, draft: EMPTY })
                        }
                        className={BUTTON_PRIMARY}
                    >
                        <Plus aria-hidden className="size-4" />
                        New combo
                    </button>
                </div>

                <div className="flex flex-wrap items-start gap-5">
                    <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-2.5">
                        <ul
                            aria-label="Combos"
                            className={cn(PANEL, 'm-0 list-none p-0')}
                        >
                            {!slots && (
                                <li className="px-5 py-4 text-[14px] text-muted-foreground">
                                    Reading combos from the keyboard…
                                </li>
                            )}
                            {slots && rows.length === 0 && !editing && (
                                <li className="px-5 py-4 text-[14px] text-muted-foreground">
                                    No combos yet. Press New combo to add one.
                                </li>
                            )}
                            {rows.map(({ entry, idx }) => {
                                if (editing?.idx === idx) return editor(editing)
                                const keys = entry.keys
                                    .filter((k) => k !== 0)
                                    .map(info)
                                const out = info(entry.output)
                                const words = `${listOf(keys.map((k) => k?.name ?? 'None'))} together send ${out?.name ?? 'nothing'}`
                                const on = !editing && shown?.idx === idx
                                return (
                                    <li
                                        key={idx}
                                        className={cn(
                                            'flex flex-wrap items-center gap-x-[18px] gap-y-2.5 border-b border-border py-3 pl-5 pr-4 last:border-b-0',
                                            on &&
                                                'shadow-[inset_0_0_0_2px_var(--foreground)]',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            aria-pressed={on}
                                            aria-label={`${words}. Show on the keyboard`}
                                            onClick={(): void =>
                                                setSelected(idx)
                                            }
                                            className="flex min-w-[250px] cursor-pointer flex-wrap items-center gap-2 bg-transparent p-0 text-left"
                                        >
                                            {keys.map((k, j) => (
                                                <Fragment key={j}>
                                                    {j > 0 && (
                                                        <span
                                                            aria-hidden
                                                            className="font-bold text-muted-foreground"
                                                        >
                                                            +
                                                        </span>
                                                    )}
                                                    <Cap info={k} />
                                                </Fragment>
                                            ))}
                                            <ArrowRight
                                                aria-hidden
                                                className="mx-1 size-5"
                                            />
                                            <Cap info={out} />
                                        </button>
                                        <div className="ml-auto flex">
                                            <button
                                                type="button"
                                                disabled={busy || !!editing}
                                                aria-label={`Edit the combo: ${words}`}
                                                onClick={(): void =>
                                                    setEditing({
                                                        idx,
                                                        draft: entry,
                                                    })
                                                }
                                                className={BUTTON_TEXT}
                                            >
                                                <Pencil aria-hidden />
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                disabled={busy || !!editing}
                                                aria-label={`Delete the combo: ${words}`}
                                                onClick={(): void =>
                                                    void remove(idx)
                                                }
                                                className={BUTTON_TEXT_DANGER}
                                            >
                                                <Trash2 aria-hidden />
                                                Delete
                                            </button>
                                        </div>
                                    </li>
                                )
                            })}
                            {editing &&
                                !isSet(slots?.[editing.idx]) &&
                                editor(editing)}
                        </ul>
                        <p className="m-0 text-[13px] leading-5 text-muted-foreground">
                            Combos work on every layer. How close together the
                            keys must be pressed is set for all of them in{' '}
                            {onOpenTiming ? (
                                <button
                                    type="button"
                                    onClick={onOpenTiming}
                                    className="cursor-pointer bg-transparent p-0 font-semibold text-primary underline underline-offset-2"
                                >
                                    Timing &amp; defaults
                                </button>
                            ) : (
                                'Timing & defaults'
                            )}
                            .
                        </p>
                    </div>

                    <aside
                        aria-label="Selected combo on the keyboard"
                        className={cn(
                            PANEL,
                            'flex max-w-[420px] flex-[1_1_300px] flex-col gap-4 p-5',
                        )}
                    >
                        <div className={LABEL}>On the keyboard</div>
                        <MiniBoard
                            picked={picked}
                            label={
                                shownInfo
                                    ? `The keyboard, with ${listOf(shownInfo.keys.map((k) => k?.label ?? ''))} picked out`
                                    : 'The keyboard'
                            }
                        />
                        <p className="m-0 text-[14px] leading-[21px]">
                            {shownInfo ? (
                                <>
                                    Press{' '}
                                    {shownInfo.keys.map((k, j) => (
                                        <Fragment key={j}>
                                            {j > 0 &&
                                                (j === shownInfo.keys.length - 1
                                                    ? ' and '
                                                    : ', ')}
                                            <strong>{k?.label}</strong>
                                        </Fragment>
                                    ))}{' '}
                                    together to send{' '}
                                    <strong>
                                        {shownInfo.output?.label ?? 'nothing'}
                                    </strong>
                                    . Pressed on their own, they type as usual.
                                </>
                            ) : editing ? (
                                'Pick the keys for this combo.'
                            ) : (
                                'Pick a combo to see its keys here.'
                            )}
                        </p>
                    </aside>
                </div>
            </section>
        </KeyPickerLookContext.Provider>
    )
}
