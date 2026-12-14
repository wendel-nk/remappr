// pattern-check: skip — UI shell, restyled to the design prototype; delegates to useConnection
import { Sparkles } from 'lucide-react'
import { NovelKeysLogo } from '@/components/NovelKeysLogo'
import { toast } from 'sonner'
import type { Transport } from '@firmware'

import { Button } from '@/ui/button'
import { APP_VERSION } from '@/lib/constants'
import { Settings } from '@/components/modals/Settings'
import { WindowControls } from '@/layout/WindowControls'
import { TrafficLightInset } from '@/layout/TrafficLightInset'
import { useConnection } from '@/hooks/use-connection'
import {
    MouseDemoButton,
    MouseStartCard,
} from '@/features/mouse/MouseStartCard'

const DRAG_REGION = { WebkitAppRegion: 'drag' } as React.CSSProperties
const NO_DRAG = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

import { ConnectionStatusBanner } from './ConnectionStatusBanner'
import { ConfigReadyBanner } from './ConfigReadyBanner'
import { TransportSection } from './TransportSection'
import { FeatureCard } from './FeatureCard'

// pattern-check: skip mechanical return-type change on an existing prop (void → Promise<boolean>)
interface StartPageProps {
    onTransportCreated: (
        t: Transport,
        communication: 'serial' | 'ble' | 'hid',
    ) => Promise<boolean>
    onDemoConnect?: () => void | Promise<void>
}

export function StartPage({
    onTransportCreated,
    onDemoConnect,
}: StartPageProps): JSX.Element {
    const {
        transports,
        haveTransports,
        hasListableTransports,
        hasSimpleConnectOnly,
        devices,
        connectingDeviceId,
        refreshing,
        refresh,
        connect,
        simpleConnect,
        requestNew,
    } = useConnection(onTransportCreated)

    if (!haveTransports) {
        return <ConnectionStatusBanner />
    }

    return (
        // Only the content below scrolls — the header carries the Electron drag
        // region and window controls, so it has to stay pinned.
        <div className="workbench-bg flex h-full flex-col overflow-hidden bg-background">
            {/* top hairline */}
            <div
                className="start-hairline h-[3px] shrink-0"
                style={{
                    background:
                        'linear-gradient(90deg, transparent, color-mix(in oklch, var(--primary) 70%, transparent), transparent)',
                }}
            />

            {/* header */}
            <header
                className="start-header relative z-[2] flex shrink-0 select-none items-center justify-between py-5 pl-7 pr-2"
                style={DRAG_REGION}
            >
                {/* clears macOS's native traffic lights; no-op elsewhere */}
                <TrafficLightInset />
                <div className="flex items-center gap-3.5" style={NO_DRAG}>
                    <NovelKeysLogo className="h-[31px] w-auto text-[var(--nk-logo)]" />
                    <span className="whitespace-nowrap bg-[var(--nk-flag)] px-2 py-[3px] text-[12px] font-bold uppercase leading-4 text-[var(--nk-on-flag)]">
                        Configurator
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                        v{APP_VERSION}
                    </span>
                </div>
                <div className="flex items-center gap-1" style={NO_DRAG}>
                    <Settings />
                    {/* native window controls (Electron, non-mac) merged into
                        the bar so the start page is a single top bar. */}
                    <div className="ml-1 flex h-9 items-stretch">
                        <WindowControls />
                    </div>
                </div>
            </header>

            {/* scroll area — everything except the pinned header */}
            <div className="flex min-h-0 flex-1 flex-col overflow-auto">
                {/* hero + content */}
                <main className="relative z-[1] flex flex-1 flex-col items-center px-6 pb-16 pt-8">
                    <div className="start-hero fade-in mb-9 max-w-[560px] text-center">
                        <div
                            className="start-compat mb-5 inline-flex items-center gap-[7px] rounded-full border px-3 py-[5px] text-[12px] font-semibold text-primary"
                            style={{
                                background:
                                    'color-mix(in oklch, var(--primary) 14%, transparent)',
                                borderColor:
                                    'color-mix(in oklch, var(--primary) 30%, transparent)',
                            }}
                        >
                            <span className="size-[7px] rounded-full bg-primary" />
                            QMK · VIA · ZMK compatible
                        </div>
                        <h1 className="mb-3 text-[40px] font-extrabold leading-[1.05] tracking-tight">
                            Configure Your Device
                        </h1>
                        <p className="text-[16px] leading-normal text-muted-foreground">
                            Connect your device to customize keymaps and
                            settings.
                        </p>
                    </div>

                    <div className="fade-in w-full max-w-[720px]">
                        <ConfigReadyBanner />

                        <TransportSection
                            transports={transports}
                            devices={devices}
                            hasListableTransports={hasListableTransports}
                            hasSimpleConnectOnly={hasSimpleConnectOnly}
                            refreshing={refreshing}
                            connectingDeviceId={connectingDeviceId}
                            onRefresh={refresh}
                            onConnect={connect}
                            onSimpleConnect={simpleConnect}
                            onRequestNew={requestNew}
                        />

                        <MouseStartCard />

                        <div className="mt-4">
                            <FeatureCard
                                icon={Sparkles}
                                title="Try Demo Mode"
                                description="Explore the configurator with a simulated NK65 or NK-M1 — no device required."
                                action={
                                    <div className="flex flex-wrap justify-center gap-2">
                                        <Button
                                            variant="secondary"
                                            onClick={() => {
                                                if (onDemoConnect) {
                                                    void onDemoConnect()
                                                    return
                                                }
                                                toast.info(
                                                    'Demo mode coming soon!',
                                                    {
                                                        description:
                                                            'This feature is currently under development.',
                                                    },
                                                )
                                            }}
                                        >
                                            NK65 Demo
                                        </Button>
                                        <MouseDemoButton />
                                    </div>
                                }
                            />
                        </div>
                    </div>
                </main>
            </div>
        </div>
    )
}
