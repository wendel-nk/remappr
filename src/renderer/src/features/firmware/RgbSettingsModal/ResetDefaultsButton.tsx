// pattern-check: skip — one button shared by both looks of the lighting controls
//
// "Reset to defaults". When the binding can't know the defaults (a connected
// keyboard) it stays focusable but inert (aria-disabled, not disabled, so the
// hover tooltip still shows), with the reason as its title; pressing it shows
// the reason as a toast, for touch and keyboard users.
import { useId } from 'react'
import { toast } from 'sonner'

import { cn } from '@/lib/cn'
import { resetButtonState } from './resetDefaults'

export function ResetDefaultsButton({
    onReset,
    unavailableReason,
    className,
    inertClassName,
}: {
    onReset?: () => void
    unavailableReason?: string
    className: string
    /** Classes for the unavailable state: keep the hover colour the same
     *  as the resting one so the inert button doesn't react to hover. */
    inertClassName: string
}): JSX.Element {
    const reasonId = useId()
    const state = resetButtonState(onReset, unavailableReason, (message) =>
        toast.info(message),
    )
    return (
        <>
            <button
                type="button"
                onClick={state.onClick}
                aria-disabled={state.unavailable || undefined}
                aria-describedby={state.unavailable ? reasonId : undefined}
                title={state.title}
                className={cn(
                    className,
                    state.unavailable &&
                        cn('cursor-not-allowed opacity-50', inertClassName),
                )}
            >
                Reset to defaults
            </button>
            {state.unavailable && (
                <span id={reasonId} hidden>
                    {state.title}
                </span>
            )}
        </>
    )
}
