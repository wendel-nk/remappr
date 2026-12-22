// pattern-check: skip — small UI component, picks which browser picker to open
//
// One button that opens the likeliest picker (see pairing.ts). Only when the
// keyboard isn't in it does the button for the next picker appear; the full
// menu of connection types stays as a small link for people who know theirs.
import { Bluetooth, Cable, ChevronDown, Plus, Usb } from 'lucide-react'
import { useMemo, useState, type JSX } from 'react'
import { Button } from '@/ui/button'
import { cn } from '@/lib/cn'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/ui/dropdown-menu'
import {
    loadLastPairKind,
    nextToTry,
    pairingOrder,
    type PairOutcome,
} from '@/features/connection/pairing'
import type { TransportFactory } from '@/transport/types'

interface PairNewButtonProps {
    transports: TransportFactory[]
    onRequestNew: (t: TransportFactory) => Promise<PairOutcome>
    variant?: 'default' | 'outline'
    size?: 'default' | 'sm'
}

// pattern-check: skip — drop unused recommended flag from existing presenter
interface TransportPresentation {
    icon: JSX.Element
    title: string
    description: string
}

function presentTransport(t: TransportFactory): TransportPresentation {
    if (t.communication === 'ble' || t.isWireless) {
        return {
            icon: <Bluetooth className="h-4 w-4 text-blue-500" />,
            title: 'Bluetooth',
            description: 'Wireless keyboards paired over BLE',
        }
    }
    if (t.communication === 'hid') {
        return {
            icon: <Cable className="h-4 w-4" />,
            title: 'USB (HID)',
            description: 'Raw HID firmware (e.g. QMK / VIA)',
        }
    }
    return {
        icon: <Usb className="h-4 w-4" />,
        title: 'USB (Serial)',
        description: 'Most ZMK keyboards over USB cable',
    }
}

export function PairNewButton({
    transports,
    onRequestNew,
    variant = 'default',
    size = 'default',
}: PairNewButtonProps): JSX.Element | null {
    const order = useMemo(
        () => pairingOrder(transports, loadLastPairKind()),
        [transports],
    )
    // The kind whose picker was closed without a keyboard, or didn't connect.
    const [missed, setMissed] = useState<TransportFactory | null>(null)
    const [busy, setBusy] = useState(false)

    if (order.length === 0) return null

    const current = missed ?? order[0]
    const other = missed ? nextToTry(order, missed) : null

    const pair = async (t: TransportFactory): Promise<void> => {
        setBusy(true)
        const outcome = await onRequestNew(t)
        setMissed(outcome === 'paired' ? null : t)
        setBusy(false)
    }

    return (
        // Centred under the empty card's text; one row under a list of devices.
        <div
            className={cn(
                'flex items-center gap-1',
                size === 'sm' ? 'flex-wrap' : 'flex-col',
            )}
        >
            <div
                aria-live="polite"
                className={cn(
                    'flex flex-wrap items-center gap-2',
                    size !== 'sm' && 'justify-center',
                )}
            >
                <Button
                    variant={other ? 'outline' : variant}
                    size={size}
                    disabled={busy}
                    onClick={() => void pair(current)}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Pair new device
                </Button>
                {other && (
                    <Button
                        size={size}
                        disabled={busy}
                        onClick={() => void pair(other)}
                    >
                        My keyboard wasn’t listed
                    </Button>
                )}
            </div>
            {order.length > 1 && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            className="text-xs font-normal text-muted-foreground"
                        >
                            Choose connection type
                            <ChevronDown className="h-3 w-3" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="center" className="w-72">
                        {order.map((t) => {
                            const p = presentTransport(t)
                            return (
                                <DropdownMenuItem
                                    key={t.label}
                                    onClick={() => void pair(t)}
                                    className="flex items-start gap-3 py-2.5"
                                >
                                    <span className="mt-0.5 shrink-0">
                                        {p.icon}
                                    </span>
                                    <span className="flex flex-col">
                                        <span className="text-sm font-medium">
                                            {p.title}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {p.description}
                                        </span>
                                    </span>
                                </DropdownMenuItem>
                            )
                        })}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
    )
}
