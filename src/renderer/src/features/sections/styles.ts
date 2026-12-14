// Pattern check: no GoF pattern (-) — rejected — shared class strings for the
// section pages, after the NK T1 store's buttons, panels and labels.

export const FOCUS =
    'outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring'

const BUTTON = `inline-flex min-h-11 items-center justify-center gap-2 border-2 px-[18px] text-[14px] font-bold uppercase leading-5 transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 ${FOCUS}`

/** Filled blue: the one main action of a panel. */
export const BUTTON_PRIMARY = `${BUTTON} border-primary bg-primary text-primary-foreground hover:border-[color-mix(in_oklab,var(--primary)_80%,black)] hover:bg-[color-mix(in_oklab,var(--primary)_80%,black)]`
/** Outlined in ink: everything else. */
export const BUTTON_SECONDARY = `${BUTTON} border-foreground bg-card text-foreground hover:bg-accent`
/** Outlined in red: actions that undo the user's setup. */
export const BUTTON_DANGER = `${BUTTON} border-destructive bg-transparent text-destructive hover:bg-destructive/10`
/** A borderless uppercase text action. */
export const BUTTON_TEXT = `inline-flex min-h-11 items-center gap-1.5 px-2 text-[13px] font-bold uppercase text-primary transition-colors hover:text-[color-mix(in_oklab,var(--primary)_80%,black)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[15px] ${FOCUS}`
/** A text action that reads as a link (the design's underlined anchors):
 *  showing more, or going somewhere else. */
export const BUTTON_LINK = `${BUTTON_TEXT} underline underline-offset-[3px]`
/** A borderless uppercase text action that removes something. */
export const BUTTON_TEXT_DANGER = `inline-flex min-h-11 items-center gap-1.5 px-2 text-[13px] font-bold uppercase text-destructive transition-colors hover:text-[color-mix(in_oklab,var(--destructive)_80%,black)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[15px] ${FOCUS}`

/** A white card with the store's hairline. */
export const PANEL =
    'border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,.05)] dark:shadow-none'

/** The store's small uppercase label. */
export const LABEL =
    'text-[11px] font-bold uppercase tracking-[.06em] text-muted-foreground'

/** A page's own heading, under the section tabs. */
export const PAGE_TITLE =
    'm-0 text-[32px] font-bold uppercase leading-[38px] text-foreground'
/** The line under a page heading. */
export const PAGE_LEDE =
    'mt-2 max-w-[600px] text-[15px] leading-[22px] text-muted-foreground'
