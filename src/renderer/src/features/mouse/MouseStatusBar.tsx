// Pattern check: no GoF pattern (-) — rejected — presentational bar over the
// mouse store, in the keyboard status bar's frame.
//
// The mouse's black state bar. Left: the mouse and how it's connected, with
// the battery through the receiver, and Disconnect (Exit demo in the demo),
// back to the start page. Right: where the last change stands.
// There is no Save button: every change goes straight to the mouse.
import type { ReactNode } from 'react'
import { Check, LoaderCircle, TriangleAlert } from 'lucide-react'

import {
    DeviceName,
    LeaveButton,
    StatusBarFrame,
} from '@/layout/shell/StatusBar'
import useMouseStore from '@/stores/mouseStore'
import { disconnectMouse } from './mouseSession'

export function MouseStatusBar(): JSX.Element {
    const view = useMouseStore((s) => s.view)
    const demo = useMouseStore((s) => s.demo)
    const wireless = useMouseStore((s) => s.wireless)
    const product = useMouseStore((s) => s.product)
    const link = useMouseStore((s) => s.link)
    const save = useMouseStore((s) => s.save)
    const updating = useMouseStore((s) => s.updating)

    const recovery = view === 'recovery'
    const how = [
        demo ? 'Simulated' : null,
        wireless ? '2.4 GHz' : demo ? null : 'USB',
    ]
        .filter(Boolean)
        .join(' ')
    const battery = !wireless
        ? null
        : link?.online
          ? `Battery ${link.battery}%`
          : link
            ? 'Mouse asleep'
            : null

    let state: ReactNode
    if (save.kind === 'saving')
        state = (
            <>
                <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
                Saving…
            </>
        )
    else if (save.kind === 'saved')
        state = (
            <>
                <Check aria-hidden className="size-3.5" />
                {save.message ?? 'Saved to mouse'}
            </>
        )
    else if (save.kind === 'error')
        state = (
            <span className="inline-flex items-center gap-2 bg-[var(--nk-flag)] px-2 py-[3px] text-[var(--nk-on-flag)]">
                <TriangleAlert aria-hidden className="size-3.5" />
                {save.message}
            </span>
        )
    else if (updating) state = 'Updating firmware'
    else if (recovery) state = 'Waiting for firmware'
    else
        state = demo
            ? 'Changes go to the simulated mouse'
            : 'Changes save straight to your mouse'

    return (
        <StatusBarFrame
            label="Mouse status"
            lead={
                <>
                    <span className="inline-flex items-center gap-2">
                        <span
                            aria-hidden
                            className={
                                recovery
                                    ? 'size-2 rounded-full bg-[var(--nk-flag)]'
                                    : 'size-2 rounded-full bg-[var(--nk-live)]'
                            }
                        />
                        {product ? <DeviceName>{product}</DeviceName> : null}
                    </span>
                    <span className="text-[var(--nk-on-bar-sub)]">
                        {[
                            recovery
                                ? 'Update mode'
                                : demo
                                  ? 'Demo'
                                  : 'Connected',
                            how,
                            battery,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </span>
                    <LeaveButton
                        demo={demo}
                        disabled={updating}
                        onClick={(): void => void disconnectMouse()}
                    />
                </>
            }
            trail={
                <span
                    role="status"
                    className="inline-flex items-center gap-2 text-[var(--nk-on-bar-sub)]"
                >
                    {state}
                </span>
            }
        />
    )
}
