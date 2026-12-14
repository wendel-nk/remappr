// Pattern check: no GoF pattern (-) — rejected — presentational row over the
// mouse store and switchProfile; no abstraction.
//
// The mouse's onboard profiles, drawn like the keymap page's layer bar. The
// pressed one is the profile the mouse uses: picking another switches the
// mouse to it, and the DPI and Buttons pages show that profile.
import { DEVICE } from './nkm1/config.js'
import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import { FOCUS, LABEL } from '@/features/sections/styles'
import { switchProfile } from './mouseSession'

export function ProfileBar(): JSX.Element {
    const profile = useMouseStore((s) => s.profile)
    const busy = useMouseStore((s) => s.save.kind === 'saving')
    const count = DEVICE.profiles

    return (
        <div
            role="group"
            aria-label="Onboard profile"
            className="flex flex-wrap items-center gap-2"
        >
            <span className={cn(LABEL, 'mr-1')}>Profile</span>
            {Array.from({ length: count }, (_, p) => (
                <button
                    key={p}
                    type="button"
                    aria-pressed={p === profile}
                    aria-label={`Profile ${p + 1}`}
                    disabled={busy && p !== profile}
                    onClick={(): void => void switchProfile(p)}
                    className={cn(
                        'inline-flex size-10 items-center justify-center border text-[14px] font-bold transition-colors disabled:opacity-60',
                        p === profile
                            ? 'border-foreground bg-foreground text-background'
                            : 'border-border bg-card text-foreground hover:border-foreground',
                        FOCUS,
                    )}
                >
                    {p + 1}
                </button>
            ))}
            <span className="ml-2 text-[13px] leading-5 text-muted-foreground">
                The mouse switches to the profile you pick.
            </span>
        </div>
    )
}
