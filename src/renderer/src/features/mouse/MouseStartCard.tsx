// Pattern check: no GoF pattern (-) — rejected — presentational card over the
// mouse session's connect and demo; no abstraction.
//
// The start page's ways in for the NK-M1: this card connects the mouse (on
// its cable, or through its 2.4 GHz receiver), and MouseDemoButton, in the
// start page's demo card, tries it with a simulated one. A mouse the browser
// already knows, on its cable or in update mode, connects without the
// chooser. "?demo=wireless" in the address makes the demo mouse sit behind a
// simulated receiver.
import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'

import useMouseStore from '@/stores/mouseStore'
import { isElectron } from '@/transport/adapter/env'
import { Button } from '@/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/ui/card'
import { MouseArt } from './MouseArt'
import {
    grantedMice,
    hasWebHid,
    isMouse,
    isReceiver,
    isUpdateMode,
} from './mouseDevices'
import type { MouseHid } from './nkm1/protocol.js'

const demoWireless = (): boolean =>
    /wireless/.test(new URLSearchParams(location.search).get('demo') ?? '')

// The mouse's protocol, firmware and screens load only when someone reaches
// for the mouse. They're fetched when the pointer or focus comes to this card,
// so they're ready by the click: the browser's device chooser has to open
// within a moment of it.
const loadSession = (): Promise<typeof import('./mouseSession')> =>
    import('./mouseSession')
const preload = (): void => {
    void loadSession()
    void import('./MouseShell')
}

export function MouseStartCard(): JSX.Element {
    const connecting = useMouseStore((s) => s.connecting)
    const status = useMouseStore((s) => s.status)
    const error = useMouseStore((s) => s.error)
    const [ready, setReady] = useState<MouseHid[]>([])
    const webHid = hasWebHid()

    // Mice this browser already has permission for, kept current as they're
    // plugged in and out.
    useEffect(() => {
        if (!webHid) return
        let cancelled = false
        const refresh = (): void => {
            void grantedMice().then((found) => {
                if (!cancelled) setReady(found)
            })
        }
        refresh()
        navigator.hid.addEventListener('connect', refresh)
        navigator.hid.addEventListener('disconnect', refresh)
        return () => {
            cancelled = true
            navigator.hid.removeEventListener('connect', refresh)
            navigator.hid.removeEventListener('disconnect', refresh)
        }
    }, [webHid])

    const readyText = ready.some(isUpdateMode)
        ? 'Ready in update mode'
        : ready.some(isMouse)
          ? 'Ready on its USB cable'
          : ready.some(isReceiver)
            ? 'Receiver plugged in'
            : null
    // Connects straight away when that can only be right: a mouse in update
    // mode (it can do nothing else until firmware installs) or on its cable
    // (faster, and it allows firmware updates). With only a receiver known,
    // the chooser still opens, so a cable or update mode the browser hasn't
    // been allowed yet can be picked instead. The desktop app allows every
    // device without asking (src/main/index.ts), so it uses what it found.
    const direct =
        ready.some((d) => isUpdateMode(d) || isMouse(d)) ||
        (ready.length > 0 && isElectron())

    return (
        <Card className="mb-8" onPointerEnter={preload} onFocus={preload}>
            <CardHeader>
                <CardTitle>NK-M1 Mouse</CardTitle>
                <CardDescription>
                    Plug in the mouse’s cable or its 2.4 GHz receiver, then
                    connect. Changes save straight to the mouse.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-5">
                    <div className="w-[44px] shrink-0">
                        <MouseArt logo={false} />
                    </div>
                    <div className="flex min-w-[180px] flex-1 flex-col gap-1">
                        <span className="text-[14.5px] font-bold">NK-M1</span>
                        <span className="text-[13px] text-muted-foreground">
                            {readyText ??
                                (webHid
                                    ? 'Works in Chrome, Edge and Opera on a computer'
                                    : 'This browser can’t talk to USB devices. Open the configurator in Chrome, Edge or Opera on a computer to set up your mouse.')}
                        </span>
                    </div>
                    <Button
                        disabled={!webHid || connecting}
                        onClick={(): void =>
                            void loadSession().then((m) =>
                                direct ? m.openMouse(ready) : m.connectMouse(),
                            )
                        }
                    >
                        {connecting && (
                            <LoaderCircle
                                aria-hidden
                                className="size-4 animate-spin"
                            />
                        )}
                        Connect mouse
                    </Button>
                </div>
                {status && (
                    <p
                        role="status"
                        className="m-0 text-[13px] font-semibold text-foreground"
                    >
                        {status}
                    </p>
                )}
                {error && (
                    <p
                        role="alert"
                        className="m-0 border-l-4 border-destructive bg-destructive/10 px-3 py-2 text-[13px] font-semibold text-destructive"
                    >
                        {error}
                    </p>
                )}
            </CardContent>
        </Card>
    )
}

/** Starts the simulated NK-M1. Its screens are fetched as the pointer or
 *  focus comes to the button, as they are for the card. */
export function MouseDemoButton(): JSX.Element {
    const connecting = useMouseStore((s) => s.connecting)
    return (
        <Button
            variant="secondary"
            disabled={connecting}
            onPointerEnter={preload}
            onFocus={preload}
            onClick={(): void =>
                void loadSession().then((m) =>
                    m.startMouseDemo({ wireless: demoWireless() }),
                )
            }
        >
            NK-M1 Demo
        </Button>
    )
}
