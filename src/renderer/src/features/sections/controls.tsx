// Pattern check: no GoF pattern (-) — rejected — the section pages' small
// shared controls, drawn like the NK T1 store's: square, bold, uppercase.
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { FOCUS, LABEL } from './styles'

/** The store's small uppercase label. */
export function Label({
    children,
    className,
}: {
    children: ReactNode
    className?: string
}): JSX.Element {
    return <span className={cn(LABEL, className)}>{children}</span>
}

/** A row of buttons, one pressed (the store's segmented control). */
export function Segmented<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string
    options: readonly { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
}): JSX.Element {
    return (
        <div
            role="group"
            aria-label={label}
            className="inline-flex border border-border bg-card"
        >
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={o.value === value}
                    onClick={(): void => onChange(o.value)}
                    className={cn(
                        'h-[38px] px-3.5 text-[13px] font-bold uppercase transition-colors',
                        o.value === value
                            ? 'bg-foreground text-background'
                            : 'text-foreground hover:bg-accent',
                        FOCUS,
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    )
}

/** An on/off switch with its label. */
export function Switch({
    checked,
    onChange,
    children,
}: {
    checked: boolean
    onChange: (checked: boolean) => void
    children: ReactNode
}): JSX.Element {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={(): void => onChange(!checked)}
            className={cn(
                'inline-flex min-h-10 items-center gap-2.5 text-[13px] font-bold uppercase text-foreground',
                FOCUS,
            )}
        >
            <span
                aria-hidden
                className={cn(
                    'relative h-5 w-9 shrink-0 border transition-colors',
                    checked
                        ? 'border-foreground bg-foreground'
                        : 'border-muted-foreground bg-card',
                )}
            >
                <span
                    className={cn(
                        'absolute top-[2px] size-3.5 transition-[left]',
                        checked
                            ? 'left-[18px] bg-[var(--nk-flag)]'
                            : 'left-[2px] bg-muted-foreground',
                    )}
                />
            </span>
            {children}
        </button>
    )
}
