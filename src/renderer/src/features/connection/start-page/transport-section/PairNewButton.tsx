// pattern-check: skip — small UI component, picks which browser picker to open
//
// One button that opens the likeliest picker (see pairing.ts). Only when it was
// closed without a pick does the button for the next picker appear; the full
// menu of connection types stays as a small link for people who know theirs,
// and for a keyboard that wouldn't open.
import { Bluetooth, Cable, ChevronDown, Plus, Usb } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type JSX } from 'react'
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
    pairingOrder,
    pairOffer,
    type PairMiss,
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

const BUSY = 'aria-disabled:cursor-default aria-disabled:opacity-50'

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
    const [miss, setMiss] = useState<PairMiss | null>(null)
    const [menuOpen, setMenuOpen] = useState(false)
    // While a picker is open the buttons are aria-disabled, not disabled: a
    // disabled button drops the keyboard focus, and it would be gone when the
    // picker closes. The ref turns repeat clicks away.
    const [busy, setBusy] = useState(false)
    const busyRef = useRef(false)
    const pairRef = useRef<HTMLButtonElement>(null)

    // "My keyboard wasn't listed" goes away when the keyboard it found won't
    // open; hand its focus to the button that tries again.
    useEffect(() => {
        if (
            miss?.outcome === 'failed' &&
            document.activeElement === document.body
        )
            pairRef.current?.focus()
    }, [miss])

    if (order.length === 0) return null

    const offer = pairOffer(order, miss)

    const pair = async (t: TransportFactory): Promise<void> => {
        if (busyRef.current) return
        busyRef.current = true
        setBusy(true)
        try {
            const outcome = await onRequestNew(t)
            setMiss(outcome === 'paired' ? null : { tried: t, outcome })
        } finally {
            busyRef.current = false
            setBusy(false)
        }
    }

    return (
        // A column centred under the empty card's text, one row under a list of
        // devices: either way the Pair button stays put when the other appears.
        <div
            className={cn(
                'flex items-center gap-1',
                size === 'sm' ? 'flex-wrap' : 'flex-col',
            )}
        >
            <div
                aria-live="polite"
                className={cn(
                    'flex items-center gap-2',
                    size === 'sm' ? 'flex-wrap' : 'flex-col',
                )}
            >
                <Button
                    ref={pairRef}
                    variant={offer.other ? 'outline' : variant}
                    size={size}
                    aria-disabled={busy}
                    // The outline look has a border; keep the width without it.
                    className={cn(
                        BUSY,
                        !offer.other &&
                            variant === 'default' &&
                            'border border-transparent',
                    )}
                    onClick={() => void pair(offer.pair)}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Pair new device
                </Button>
                {offer.other && (
                    <Button
                        size={size}
                        aria-disabled={busy}
                        className={BUSY}
                        onClick={() => void pair(offer.other!)}
                    >
                        My keyboard wasn’t listed
                    </Button>
                )}
            </div>
            {order.length > 1 && (
                <DropdownMenu
                    open={menuOpen}
                    onOpenChange={(open) => setMenuOpen(open && !busy)}
                >
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            aria-disabled={busy}
                            className={cn(
                                BUSY,
                                'text-xs font-normal text-muted-foreground',
                            )}
                        >
                            {miss?.outcome === 'failed'
                                ? 'Try another connection type'
                                : 'Choose connection type'}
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
