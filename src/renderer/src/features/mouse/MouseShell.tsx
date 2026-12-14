// Pattern check: no GoF pattern (-) — rejected — the mouse screens' layout:
// a switch over the open section, composition only.
//
// The NK-M1 in the configurator, laid out like the keyboard editor: the black
// status bar, the header with this mouse's sections (DPI, Buttons, Sensor,
// Device), then the page. DPI, Buttons and Sensor show the profile bar and
// the mouse drawing beside the page; on Buttons the drawing's markers open
// each button's editor.
import { useEffect, useMemo, useRef } from 'react'
import { toast } from 'sonner'

import { cn } from '@/lib/cn'
import { AppHeader } from '@/layout/shell/AppHeader'
import useMouseStore, { type MouseSection } from '@/stores/mouseStore'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { PANEL } from '@/features/sections/styles'
import { MouseArt } from './MouseArt'
import { MouseRecovery } from './MouseRecovery'
import { MouseStatusBar } from './MouseStatusBar'
import { ProfileBar } from './ProfileBar'
import { BUTTONS } from './nkm1/config.js'
import {
    defaultBytes,
    disconnectMouse,
    sameBytes,
    slotBytes,
} from './mouseSession'
import { ButtonsPage } from './pages/ButtonsPage'
import { DpiPage } from './pages/DpiPage'
import { MouseDevicePage } from './pages/MouseDevicePage'
import { SensorPage } from './pages/SensorPage'

const MOUSE_SECTIONS: readonly { id: MouseSection; label: string }[] = [
    { id: 'dpi', label: 'DPI' },
    { id: 'buttons', label: 'Buttons' },
    { id: 'sensor', label: 'Sensor' },
    { id: 'device', label: 'Device' },
]

const setSection = (section: MouseSection): void =>
    useMouseStore.setState({ section })

/** The mouse drawing beside the page, with what it's set to below it. */
function MouseStage({ section }: { section: MouseSection }): JSX.Element {
    const product = useMouseStore((s) => s.product)
    const profile = useMouseStore((s) => s.profile)
    const dpi = useMouseStore((s) => s.dpi)
    const rate = useMouseStore((s) => s.params?.pollingRate)
    const matrix = useMouseStore((s) => s.matrices[s.profile])
    const open = useMouseStore((s) => s.openButton)
    const buttons = section === 'buttons'

    const changed = useMemo(
        () =>
            new Set(
                matrix
                    ? BUTTONS.filter(
                          (b) =>
                              !sameBytes(slotBytes(b, matrix), defaultBytes(b)),
                      ).map((b) => b.id)
                    : [],
            ),
        [matrix],
    )
    const stage = dpi?.stages[dpi.current]
    const caption = buttons
        ? 'Pick a button to change what it does'
        : stage && rate
          ? `Profile ${profile + 1} · ${stage.x.toLocaleString()} DPI · ${rate.toLocaleString()} Hz`
          : ''

    return (
        <aside
            aria-label={`${product} drawing`}
            className={cn(
                PANEL,
                'flex w-full max-w-[340px] flex-[1_1_260px] flex-col items-center gap-3 px-6 pb-5 pt-7',
            )}
        >
            <div className="w-full max-w-[250px]">
                <MouseArt
                    label={product}
                    buttons={buttons ? BUTTONS : undefined}
                    selected={open}
                    changed={changed}
                    onPick={(id): void =>
                        useMouseStore.setState({
                            openButton: open === id ? null : id,
                        })
                    }
                />
            </div>
            <p className="m-0 min-h-5 text-center text-[13px] font-semibold uppercase leading-5 text-muted-foreground">
                {caption}
            </p>
        </aside>
    )
}

function MousePage({ section }: { section: MouseSection }): JSX.Element {
    if (section === 'device') return <MouseDevicePage />
    return (
        <>
            <ProfileBar />
            <div className="flex flex-wrap items-start gap-6">
                <MouseStage section={section} />
                <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
                    {section === 'dpi' ? (
                        <DpiPage />
                    ) : section === 'buttons' ? (
                        <ButtonsPage />
                    ) : (
                        <SensorPage />
                    )}
                </div>
            </div>
        </>
    )
}

export function MouseShell(): JSX.Element {
    const view = useMouseStore((s) => s.view)
    const section = useMouseStore((s) => s.section)
    const updating = useMouseStore((s) => s.updating)
    const recovery = view === 'recovery'
    const label = recovery
        ? 'Update mode'
        : (MOUSE_SECTIONS.find((s) => s.id === section)?.label ?? 'DPI')

    // Each section opens at its top.
    const scrollRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0 })
    }, [section])

    // The logo: back to the start page, but never in the middle of an update.
    const goHome = (): void => {
        if (updating) toast('Wait for the firmware update to finish.')
        else void disconnectMouse()
    }

    return (
        <div className="app-shell flex h-full min-h-0 flex-col bg-background font-sans text-foreground">
            <MouseStatusBar />
            <AppHeader
                sections={recovery ? [] : MOUSE_SECTIONS}
                active={section}
                onSelect={setSection}
                onHome={goHome}
                history={false}
            />
            <div
                ref={scrollRef}
                className="app-ground min-h-0 flex-1 overflow-y-auto"
            >
                <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 pb-7 pt-5">
                    <h1 className="sr-only">{label}</h1>
                    <ErrorBoundary key={recovery ? 'recovery' : section}>
                        {recovery ? (
                            <MouseRecovery />
                        ) : (
                            <MousePage section={section} />
                        )}
                    </ErrorBoundary>
                </main>
            </div>
        </div>
    )
}
