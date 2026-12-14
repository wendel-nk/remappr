import { JSX, Suspense, lazy, useCallback, useEffect } from 'react'
import type { Transport } from '@firmware'
import { isUnlocked, pickAdapter } from '@firmware'
import { connectNk65Demo } from '@/lib/nk65Demo'
import { rememberConnectedDeviceName } from '@/transport/web-serial'
import { LockedOverlay } from '@/features/connection/LockedOverlay'
import { DongleLanding } from '@/features/connection/DongleLanding'
import useConnectionStore from '@/stores/connectionStore'
import useUserSettingsStore from '@/stores/userSettingsStore'
import undoRedoStore from '@/stores/undoRedoStore'
import { AppShell } from '@/layout/shell/AppShell'
import useMouseStore from '@/stores/mouseStore'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { Toaster } from '@/ui/sonner'
// import { Footer } from '@/layout/Footer'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { toast } from 'sonner'
import { StartPage } from '@/features/connection/start-page/StartPage'
import useBuilderStore from '@/stores/builderStore'
import { UpdateNotification } from '@/components/UpdateNotification'
import { TitleBar } from '@/layout/TitleBar'
import { isElectron as isElectronEnv } from '@/transport'
import { useConfigRuntimeSync } from '@/hooks/use-config-runtime-sync'
import { withSaveMode } from '@/lib/saveMode'
import { categoryForFirmware } from '@/lib/adapterCategories'

// Code-split the full-screen builder: it drags in Monaco (multi-MB), which
// otherwise lands in the entry chunk for users who never open the builder.
const Builder = lazy(() =>
    import('@/features/builder').then((m) => ({ default: m.Builder })),
)
// The NK-M1 mouse's screens, once a mouse (or its demo) is connected from the
// start page's mouse card.
const MouseShell = lazy(() =>
    import('@/features/mouse/MouseShell').then((m) => ({
        default: m.MouseShell,
    })),
)

// Abort a connection attempt whose adapter handshake never answers (e.g. a
// silent / half-flashed device) so the UI recovers instead of hanging on
// "Connecting" forever. Generous enough not to trip a slow-but-valid BLE link.
const CONNECT_TIMEOUT_MS = 15_000

function App(): JSX.Element {
    // pattern-check: skip — UI sweep, replace store-connection with store-service
    // Field-scoped selectors — a bare useConnectionStore() re-renders the app
    // shell (and the whole editor subtree) on every unrelated field change.
    const service = useConnectionStore((s) => s.service)
    const setService = useConnectionStore((s) => s.setService)
    const setDeviceName = useConnectionStore((s) => s.setDeviceName)
    const setLockState = useConnectionStore((s) => s.setLockState)
    const setConnectionAbort = useConnectionStore((s) => s.setConnectionAbort)
    const lockState = useConnectionStore((s) => s.lockState)
    const reset = undoRedoStore((s) => s.reset)

    // Raise visual-editor edits back into the config (source of truth) so the
    // download modal compiles what the user sees. Mock/demo only.
    useConfigRuntimeSync()

    const updateLockState = useCallback(async (): Promise<void> => {
        if (!service) return
        const next = await service.getLockState()
        setLockState(next)
    }, [service, setLockState])

    useEffect(() => {
        if (!service) {
            reset()
            setLockState('locked')
            // Disconnecting (or closing the demo) ends any builder→editor session,
            // so a subsequently connected real device shows no "back to Builder".
            useBuilderStore.getState().setCameFromBuilder(false)
            return
        }
        updateLockState()
        return service.onLockStateChanged(setLockState)
    }, [service, setLockState, reset, updateLockState])

    const setPreferredAdapterCategory = useUserSettingsStore(
        (s) => s.setPreferredAdapterCategory,
    )
    // Follow the connected device: point the settings screen at whichever family
    // this firmware belongs to, resolved against the adapter registry rather than
    // a name table. A device with no declared family (the demo mock) leaves the
    // user's choice alone; disconnecting clears it back to "not chosen".
    useEffect(() => {
        if (!service) {
            setPreferredAdapterCategory(null)
            return
        }
        const category = categoryForFirmware(service.deviceInfo.firmware)
        if (category) setPreferredAdapterCategory(category)
    }, [service, setPreferredAdapterCategory])

    const onConnect = async (
        t: Transport,
        communication: 'serial' | 'ble' | 'hid',
    ): Promise<boolean> => {
        const adapter = await pickAdapter(t, { transportKind: communication })
        if (!adapter) {
            toast.error('Failed to connect to the selected device.', {
                description: 'No firmware adapter handled the device.',
            })
            return false
        }
        // Fresh controller per attempt: the handshake below can hang on a silent
        // device, so a timeout aborts it (adapter.connect honours the signal).
        // A previously-aborted controller would poison the retry, so publish a
        // new one to the store — disconnect still aborts whichever is live.
        const abort = new AbortController()
        setConnectionAbort(abort)
        const timeout = setTimeout(
            () => abort.abort(new Error('Connection timed out')),
            CONNECT_TIMEOUT_MS,
        )
        try {
            const next = await adapter.connect(t, abort.signal)
            // Re-apply a previously imported QMK/VIA/Keychron layout BEFORE the
            // service is exposed, so the first keymap read (Drawer) already
            // reflects it. Doing it here — rather than in a sibling effect —
            // keeps it off the same transport at the same time as the initial
            // getKeymap, avoiding a last-writer-wins race on the keymap store.
            try {
                await next.sideload?.restoreCached?.()
            } catch (err) {
                console.warn('Failed to restore cached layout', err)
            }
            next.onClosed((): void => {
                setDeviceName(null)
                setService(null)
            })
            setDeviceName(next.deviceInfo.name)
            if (communication === 'serial') {
                rememberConnectedDeviceName(next.deviceInfo.name)
            }
            // Attach the save-mode controller (Settings → Communication →
            // Auto-save, default off): automatic firmwares stage keymap edits
            // until Save in manual mode; manual firmwares (ZMK/Remappr)
            // auto-commit debounced in auto mode. Toggling later just flips
            // the wrapper's flag — the service is never swapped.
            const svc = withSaveMode(
                next,
                useUserSettingsStore.getState().autosave,
            )
            setService(svc, communication)
            return true
        } catch (err) {
            toast.error('Failed to connect to the selected device.', {
                description: err instanceof Error ? err.message : String(err),
            })
            return false
        } finally {
            clearTimeout(timeout)
        }
    }

    const onDemoConnect = async (): Promise<void> => {
        try {
            const next = connectNk65Demo()
            next.onClosed((): void => {
                setDeviceName(null)
                setService(null)
            })
            setDeviceName(next.deviceInfo.name)
            setService(next)
        } catch (err) {
            toast.error('Failed to start demo mode.', {
                description: err instanceof Error ? err.message : String(err),
            })
        }
    }

    const isElectron = isElectronEnv()

    useEffect(() => {
        if (!isElectron) return
        document.body.classList.add('app-electron')
        return () => document.body.classList.remove('app-electron')
    }, [isElectron])

    // Pause the per-key RGB glow animations while the window/tab is hidden — frees the
    // compositor from re-filtering N hue-rotate layers when nothing is on screen.
    useEffect(() => {
        const sync = (): void => {
            document.body.classList.toggle('kl-paused', document.hidden)
        }
        sync()
        document.addEventListener('visibilitychange', sync)
        return () => document.removeEventListener('visibilitychange', sync)
    }, [])

    const builderOpen = useBuilderStore((s) => s.open)
    // An NK-M1 mouse (or the mouse demo) has its own screens, from the
    // start page's mouse card; see features/mouse.
    const mouseOpen = useMouseStore((s) => s.view !== 'none')

    // A dongle has no keymap — it lands on the node roster (DongleLanding), which
    // gets the standalone TitleBar like the locked/start states, not the editor
    // chrome.
    const showEditor =
        !!service &&
        service.kind !== 'dongle' &&
        !(service.capabilities.lock && !isUnlocked(lockState))

    return (
        <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
            <div className="flex h-screen flex-col overflow-hidden">
                {/* The editor, the full-screen builder, and the start page each
                    own a header with an inline drag region + window controls;
                    only the locked overlay (service present but locked) still
                    needs the standalone drag bar. */}
                {!showEditor && !builderOpen && !!service && <TitleBar />}
                <div className="flex-1 min-h-0 overflow-hidden">
                    {builderOpen ? (
                        <ErrorBoundary>
                            <Suspense fallback={null}>
                                <Builder />
                            </Suspense>
                        </ErrorBoundary>
                    ) : service ? (
                        service.capabilities.lock && !isUnlocked(lockState) ? (
                            <ErrorBoundary>
                                <LockedOverlay />
                            </ErrorBoundary>
                        ) : service.kind === 'dongle' ? (
                            <ErrorBoundary>
                                <DongleLanding />
                            </ErrorBoundary>
                        ) : (
                            <ErrorBoundary>
                                {/* The NovelKeys shell: status bar, section
                                    tabs, one page per section. The classic
                                    sidebar shell (Drawer + Header +
                                    KeymapEditor) is no longer mounted. */}
                                <AppShell />
                            </ErrorBoundary>
                        )
                    ) : mouseOpen ? (
                        <ErrorBoundary>
                            <Suspense fallback={null}>
                                <MouseShell />
                            </Suspense>
                        </ErrorBoundary>
                    ) : (
                        <ErrorBoundary>
                            <StartPage
                                onTransportCreated={onConnect}
                                onDemoConnect={onDemoConnect}
                            />
                        </ErrorBoundary>
                    )}
                </div>
            </div>
            <UpdateNotification />
            <Toaster richColors position="top-center" />
        </ThemeProvider>
    )
}

export default App
