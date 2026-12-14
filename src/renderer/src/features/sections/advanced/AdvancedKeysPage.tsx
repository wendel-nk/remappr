// Pattern check: no GoF pattern (-) — rejected — page composition: a side list
// over the existing dynamic-entry editors and settings dialogs.
//
// Advanced keys: everything beyond one key, one action. Tap dance, combos,
// key overrides and alt repeat (the classic "Dynamic entries" sheet) open in
// the page, with how many of each the keyboard has beside them; combos as the
// design's list. Conditional layers, autocorrect, timing and behaviors
// (classic toolbar dialogs) still open as dialogs from the same list.
import {
    lazy,
    useState,
    type ComponentType,
    type LazyExoticComponent,
} from 'react'
import { ArrowUpRight } from 'lucide-react'

import { MountOnDemand } from '@/components/MountOnDemand'
import { KeyPickerLookContext } from '@/features/actions/keyPickerLook'
import { AltRepeatKeyTab } from '@/features/dynamic/tabs/AltRepeatKeyTab'
import { KeyOverrideTab } from '@/features/dynamic/tabs/KeyOverrideTab'
import { TapDanceTab } from '@/features/dynamic/tabs/TapDanceTab'
import { cn } from '@/lib/cn'
import useConnectionStore from '@/stores/connectionStore'
import { FOCUS, LABEL, PAGE_LEDE, PAGE_TITLE, PANEL } from '../styles'
import { CombosList } from './CombosList'
import { useEntryCounts } from './useEntryCounts'

type EntryId = 'td' | 'combo' | 'ko' | 'ark'
type DialogId = 'conditional' | 'autocorrect' | 'timing' | 'behaviors'

const ENTRIES: { id: EntryId; label: string; lede: string }[] = [
    {
        id: 'td',
        label: 'Tap dance',
        lede: 'One key, different jobs: tap it once, tap it twice, or hold it.',
    },
    {
        id: 'combo',
        label: 'Combos',
        lede: 'Press two or more keys at the same time to send a different key. Handy for Esc, Tab and Enter without leaving the home row.',
    },
    {
        id: 'ko',
        label: 'Key overrides',
        lede: 'Change what a key sends while a modifier is held, like Shift and Backspace for Delete.',
    },
    {
        id: 'ark',
        label: 'Alt repeat',
        lede: 'Choose what the Alt Repeat key sends after each key you press.',
    },
]

interface DialogProps {
    opened: boolean
    onClose: () => void
}
type LazyDialog = LazyExoticComponent<ComponentType<DialogProps>>
const lazyDialog = (
    load: () => Promise<ComponentType<DialogProps>>,
): LazyDialog => lazy(async () => ({ default: await load() }))

const DIALOGS: {
    id: DialogId
    label: string
    group: 'keys' | 'timing'
    Dialog: LazyDialog
}[] = [
    {
        id: 'conditional',
        label: 'Conditional layers',
        group: 'keys',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/ConditionalLayersModal').then(
                (m) => m.ConditionalLayersModal,
            ),
        ),
    },
    {
        id: 'autocorrect',
        label: 'Autocorrect',
        group: 'keys',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/AutocorrectModal').then(
                (m) => m.AutocorrectModal,
            ),
        ),
    },
    {
        id: 'timing',
        label: 'Timing & defaults',
        group: 'timing',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/TimingDefaultsModal').then(
                (m) => m.TimingDefaultsModal,
            ),
        ),
    },
    {
        id: 'behaviors',
        label: 'Behaviors',
        group: 'timing',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/BehaviorDefsModal').then(
                (m) => m.BehaviorDefsModal,
            ),
        ),
    },
]

const NAV_ITEM =
    'flex min-h-12 w-full items-center justify-between gap-3 border-b border-border px-4 text-left text-[13px] font-bold uppercase transition-colors'

export function AdvancedKeysPage(): JSX.Element | null {
    const service = useConnectionStore((s) => s.service)
    const [picked, setPicked] = useState<EntryId | null>(null)
    const [dialog, setDialog] = useState<DialogId | null>(null)
    // Bumped after an edit, so the counts beside each item are read again.
    const [version, setVersion] = useState(0)
    const inUse = useEntryCounts(service, version)
    if (!service) return null

    const counts = service.dynamic?.getCounts()
    const entries = ENTRIES.filter(({ id }) =>
        id === 'td'
            ? !!counts?.tapDance
            : id === 'combo'
              ? !!counts?.combo
              : id === 'ko'
                ? !!counts?.keyOverride
                : !!service.dynamic?.getAltRepeatKey,
    )
    // Conditional layers, autocorrect, timing and behaviors all ride on the
    // firmware's limits report, as in the classic toolbar.
    const dialogs = service.limits ? DIALOGS : []
    const active = entries.find((e) => e.id === picked) ?? entries[0]
    const openTiming = dialogs.some((d) => d.id === 'timing')
        ? (): void => setDialog('timing')
        : undefined
    const countOf = (id: EntryId): number | undefined =>
        id === 'td'
            ? inUse.td
            : id === 'combo'
              ? inUse.combo
              : id === 'ko'
                ? inUse.ko
                : undefined

    const dialogButton = (d: (typeof DIALOGS)[number]): JSX.Element => (
        <button
            key={d.id}
            type="button"
            onClick={(): void => setDialog(d.id)}
            className={cn(
                NAV_ITEM,
                'bg-card text-foreground hover:bg-accent',
                FOCUS,
            )}
        >
            {d.label}
            <ArrowUpRight
                aria-label="opens a dialog"
                className="size-4 text-muted-foreground"
            />
        </button>
    )

    return (
        <div className="flex flex-wrap items-start gap-6">
            <nav
                aria-label="Advanced keys"
                className={cn(
                    'flex max-w-[280px] flex-[1_1_240px] flex-col',
                    PANEL,
                )}
            >
                {entries.map((e) => {
                    const on = e.id === active?.id
                    const n = countOf(e.id)
                    return (
                        <button
                            key={e.id}
                            type="button"
                            aria-current={on ? 'page' : undefined}
                            onClick={(): void => {
                                setPicked(e.id)
                                // pick up edits made in the item just left
                                if (!on) setVersion((v) => v + 1)
                            }}
                            className={cn(
                                NAV_ITEM,
                                on
                                    ? 'bg-foreground text-background'
                                    : 'bg-card text-foreground hover:bg-accent',
                                FOCUS,
                            )}
                        >
                            {e.label}
                            {n !== undefined && (
                                <span
                                    aria-label={`${n} set up`}
                                    className={
                                        on
                                            ? 'bg-[var(--nk-flag)] px-[7px] py-0.5 text-[12px] font-bold text-[var(--nk-on-flag)]'
                                            : 'text-[12px] font-semibold text-muted-foreground'
                                    }
                                >
                                    {n}
                                </span>
                            )}
                        </button>
                    )
                })}
                {dialogs.filter((d) => d.group === 'keys').map(dialogButton)}
                {dialogs.some((d) => d.group === 'timing') && (
                    <>
                        <div className={cn(LABEL, 'px-4 pb-2 pt-[18px]')}>
                            Timing
                        </div>
                        {dialogs
                            .filter((d) => d.group === 'timing')
                            .map(dialogButton)}
                    </>
                )}
            </nav>

            {active?.id === 'combo' && counts ? (
                <CombosList
                    service={service}
                    count={counts.combo}
                    title={active.label}
                    lede={active.lede}
                    onOpenTiming={openTiming}
                    onChanged={(): void => setVersion((v) => v + 1)}
                />
            ) : (
                <KeyPickerLookContext.Provider value="nk">
                    <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
                        {active ? (
                            <>
                                <div>
                                    <h2 className={PAGE_TITLE}>
                                        {active.label}
                                    </h2>
                                    <p className={PAGE_LEDE}>{active.lede}</p>
                                </div>
                                <div className={cn(PANEL, 'p-5')}>
                                    {active.id === 'td' && counts && (
                                        <TapDanceTab
                                            service={service}
                                            count={counts.tapDance}
                                            opened
                                        />
                                    )}
                                    {active.id === 'ko' && counts && (
                                        <KeyOverrideTab
                                            service={service}
                                            count={counts.keyOverride}
                                            opened
                                        />
                                    )}
                                    {active.id === 'ark' && (
                                        <AltRepeatKeyTab
                                            service={service}
                                            opened
                                        />
                                    )}
                                </div>
                            </>
                        ) : (
                            <div>
                                <h2 className={PAGE_TITLE}>Advanced keys</h2>
                                <p className={PAGE_LEDE}>
                                    Pick a setting from the list. Each opens in
                                    its own dialog.
                                </p>
                            </div>
                        )}
                    </section>
                </KeyPickerLookContext.Provider>
            )}

            {DIALOGS.map(({ id, Dialog }) => (
                <MountOnDemand key={id} when={dialog === id}>
                    <Dialog
                        opened={dialog === id}
                        onClose={(): void => setDialog(null)}
                    />
                </MountOnDemand>
            ))}
        </div>
    )
}
