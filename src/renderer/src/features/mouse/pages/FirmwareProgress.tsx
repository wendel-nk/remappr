// Pattern check: no GoF pattern (-) — rejected — presentational progress
// panel over the mouse store's firmware state.
//
// A firmware install as it happens: the step, a bar while the image is sent,
// and the "Allow update mode" button when the browser needs the person to
// pick the mouse in update mode.
import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import { BUTTON_PRIMARY } from '@/features/sections/styles'
import { allowUpdateMode } from '../mouseSession'

export function FirmwareProgress(): JSX.Element | null {
    const flash = useMouseStore((s) => s.flash)
    if (!flash) return null
    const pct =
        flash.fraction === null ? null : Math.round(flash.fraction * 100)
    return (
        <div
            className={cn(
                'flex flex-col gap-3 border px-4 py-3.5',
                flash.failed
                    ? 'border-destructive bg-destructive/10'
                    : 'border-border bg-background/60',
            )}
        >
            <p
                id="mouse-flash-step"
                role="status"
                aria-live="polite"
                className={cn(
                    'm-0 text-[14px] font-semibold leading-5',
                    flash.failed && 'text-destructive',
                )}
            >
                {flash.step}
            </p>
            {pct !== null && (
                <div
                    role="progressbar"
                    aria-labelledby="mouse-flash-step"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    className="h-2.5 w-full overflow-hidden border border-foreground bg-card"
                >
                    <span
                        className="block h-full bg-primary transition-[width] duration-150"
                        style={{ width: `${pct}%` }}
                    />
                </div>
            )}
            {flash.permit && (
                <div>
                    <button
                        type="button"
                        onClick={(): void => void allowUpdateMode()}
                        className={BUTTON_PRIMARY}
                    >
                        Allow update mode
                    </button>
                </div>
            )}
        </div>
    )
}
