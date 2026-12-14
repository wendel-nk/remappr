// Pattern check: no GoF pattern (-) — rejected — presentational bar over the
// connection store and the shared save hook; nothing to abstract.
//
// The editor's top line, drawn as the store's black state bar. Left: the
// connected keyboard's name, first and brightest, then how it is connected,
// and Disconnect (Exit demo in the demo), back to the start page. Right:
// whether edits are on the keyboard yet, with Discard and Save when the
// firmware stages edits until saved. In
// the desktop app it is also the window's drag region, clear of the macOS
// traffic lights, with the Windows/Linux window buttons at its end. The mouse
// screens draw their own line in the same frame (StatusBarFrame).
import type { CSSProperties, ReactNode } from 'react'
import { Check, LoaderCircle, LogOut } from 'lucide-react'

import useConnectionStore from '@/stores/connectionStore'
import { useSaveControls } from '@/layout/toolbar/useSaveControls'
import { TrafficLightInset } from '@/layout/TrafficLightInset'
import { WindowControls } from '@/layout/WindowControls'

const drag = { WebkitAppRegion: 'drag' } as CSSProperties
const noDrag = { WebkitAppRegion: 'no-drag' } as CSSProperties

/** The black bar itself: what's connected on the left, where changes stand
 *  on the right. Also the desktop window's drag region. */
export function StatusBarFrame({
    label,
    lead,
    trail,
}: {
    label: string
    lead: ReactNode
    trail: ReactNode
}): JSX.Element {
    return (
        <section
            aria-label={label}
            className="app-status-bar flex min-h-8 shrink-0 select-none items-stretch bg-[var(--nk-bar)] text-[12px] font-semibold uppercase leading-4 tracking-[.04em] text-[var(--nk-on-bar)]"
            style={drag}
        >
            <TrafficLightInset />
            <div className="flex flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-6 py-2">
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                    {lead}
                </div>
                <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-1"
                    style={noDrag}
                >
                    {trail}
                </div>
            </div>
            <div className="flex" style={noDrag}>
                <WindowControls />
            </div>
        </section>
    )
}

/** The connected device's name, the brightest thing on the bar. */
export function DeviceName({ children }: { children: ReactNode }): JSX.Element {
    return (
        <span
            data-testid="connected-device-name"
            className="text-[13px] font-bold tracking-[.06em] text-[var(--nk-on-bar)]"
        >
            {children}
        </span>
    )
}

const BAR_BUTTON =
    'inline-flex h-6 items-center px-2.5 font-bold uppercase tracking-[.04em] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--nk-flag)]'

/** Back to the start page from either bar: Exit demo in a demo, otherwise
 *  Disconnect. Kept out of the desktop window's drag region, so it clicks. */
export function LeaveButton({
    demo,
    disabled,
    onClick,
}: {
    demo: boolean
    disabled?: boolean
    onClick: () => void
}): JSX.Element {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            style={noDrag}
            className={`${BAR_BUTTON} -my-1 gap-1.5 text-[var(--nk-on-bar)] hover:bg-[var(--nk-bar-raised)] disabled:pointer-events-none disabled:opacity-40`}
        >
            <LogOut aria-hidden className="size-3.5" />
            {demo ? 'Exit demo' : 'Disconnect'}
        </button>
    )
}

export function StatusBar({ onLeave }: { onLeave: () => void }): JSX.Element {
    const service = useConnectionStore((s) => s.service)
    const parentService = useConnectionStore((s) => s.parentService)
    const deviceName = useConnectionStore((s) => s.deviceName)
    const communication = useConnectionStore((s) => s.communication)
    const {
        managed,
        autoSaveActive,
        showSaveControls,
        unsaved,
        save,
        discard,
    } = useSaveControls()

    const demo = !!service?.capabilities.demo
    const node = !!parentService
    const name =
        deviceName?.trim() || service?.deviceInfo.name?.trim() || 'Keyboard'
    const link = demo
        ? 'Simulated'
        : communication === 'ble'
          ? 'Bluetooth'
          : 'USB'

    let state: ReactNode = null
    if (demo) state = 'Changes aren’t saved in the demo'
    else if (service?.capabilities.readOnly) state = 'Read-only'
    else if (managed)
        state =
            unsaved && autoSaveActive ? (
                <>
                    <LoaderCircle
                        aria-hidden
                        className="size-3.5 animate-spin"
                    />
                    Saving…
                </>
            ) : unsaved ? (
                'Unsaved changes'
            ) : (
                <>
                    <Check aria-hidden className="size-3.5" />
                    Saved to keyboard
                </>
            )

    return (
        <StatusBarFrame
            label="Keyboard status"
            lead={
                <>
                    <span className="inline-flex items-center gap-2">
                        <span
                            aria-hidden
                            className="size-2 rounded-full bg-[var(--nk-live)]"
                        />
                        <DeviceName>{name}</DeviceName>
                    </span>
                    <span className="text-[var(--nk-on-bar-sub)]">
                        {demo ? 'Demo' : node ? 'Node' : 'Connected'} · {link}
                    </span>
                    <LeaveButton demo={demo} onClick={onLeave} />
                </>
            }
            trail={
                <>
                    <span
                        role="status"
                        className="inline-flex items-center gap-2 text-[var(--nk-on-bar-sub)]"
                    >
                        {state}
                    </span>
                    {showSaveControls && unsaved && (
                        <>
                            <button
                                type="button"
                                onClick={(): void => void discard()}
                                className={`${BAR_BUTTON} text-[var(--nk-on-bar)] hover:bg-[var(--nk-bar-raised)]`}
                            >
                                Discard
                            </button>
                            <button
                                type="button"
                                onClick={(): void => void save()}
                                className={`${BAR_BUTTON} bg-[var(--nk-flag)] text-[var(--nk-on-flag)] hover:brightness-95`}
                            >
                                Save to keyboard
                            </button>
                        </>
                    )}
                </>
            }
        />
    )
}
