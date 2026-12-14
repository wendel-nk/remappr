// Pattern check: no GoF pattern (-) — rejected — presentational header over the
// section, undo and builder stores; nothing to abstract.
//
// The editor's header, after the NK T1 store's: the NovelKeys logo and the
// yellow "Configurator" flag (back to the start page), the section tabs, then
// undo, redo, Help (NovelKeys support) and Settings. Everything the classic header's icon row
// and sidebar held now lives in a section: see layout/shell/sections.ts. The
// mouse screens use it too, with their own sections and no undo or redo
// (their changes go straight to the mouse).
import { useState } from 'react'
import {
    Blocks,
    CircleHelp,
    Redo2,
    Settings as SettingsIcon,
    Undo2,
} from 'lucide-react'

import { NovelKeysLogo } from '@/components/NovelKeysLogo'
import { Settings } from '@/components/modals/Settings'
import { NK_SUPPORT_URL } from '@/lib/constants'
import { cn } from '@/lib/cn'
import useBuilderStore from '@/stores/builderStore'
import undoRedoStore from '@/stores/undoRedoStore'

const FOCUS =
    'outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-ring'

const TOOL = cn(
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-2.5 text-[13px] font-bold uppercase text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40',
    FOCUS,
)

interface AppHeaderProps<T extends string> {
    sections: readonly { id: T; label: string }[]
    active: T
    onSelect: (section: T) => void
    /** The logo: back to the start page, leaving the device. */
    onHome: () => void
    /** Undo and redo; off where changes save at once. */
    history?: boolean
}

export function AppHeader<T extends string>({
    sections,
    active,
    onSelect,
    onHome,
    history = true,
}: AppHeaderProps<T>): JSX.Element {
    const undo = undoRedoStore((s) => s.undo)
    const redo = undoRedoStore((s) => s.redo)
    // Derived booleans so the buttons re-render only when a stack flips
    // empty ⇄ non-empty, not on every push.
    const canUndo = undoRedoStore((s) => s.undoStack.length > 0)
    const canRedo = undoRedoStore((s) => s.redoStack.length > 0)
    const cameFromBuilder = useBuilderStore((s) => s.cameFromBuilder)
    const returnToBuilder = useBuilderStore((s) => s.returnToBuilder)
    const [settingsOpen, setSettingsOpen] = useState(false)

    return (
        <header className="app-shell-header flex shrink-0 flex-wrap items-stretch gap-x-7 border-b border-border bg-card px-6 text-card-foreground">
            <button
                type="button"
                onClick={onHome}
                aria-label="NovelKeys Configurator: back to the start page"
                title="Back to the start page"
                className={cn('flex min-h-[72px] items-center gap-3.5', FOCUS)}
            >
                <NovelKeysLogo className="h-[23px] w-auto text-[var(--nk-logo)]" />
                <span className="whitespace-nowrap bg-[var(--nk-flag)] px-2 py-[3px] text-[12px] font-bold uppercase leading-4 text-[var(--nk-on-flag)]">
                    Configurator
                </span>
            </button>

            <nav
                aria-label="Sections"
                data-coach="tools"
                className="flex flex-1 flex-wrap items-stretch gap-x-0.5"
            >
                {sections.map(({ id, label }) => (
                    <button
                        key={id}
                        type="button"
                        aria-current={id === active ? 'page' : undefined}
                        onClick={(): void => onSelect(id)}
                        className={cn(
                            'flex min-h-[72px] items-center whitespace-nowrap px-3.5 text-[14px] font-bold uppercase tracking-[.02em] transition-colors',
                            id === active
                                ? 'text-foreground shadow-[inset_0_-4px_0_var(--nk-flag)]'
                                : 'text-muted-foreground hover:text-foreground',
                            FOCUS,
                        )}
                    >
                        {label}
                    </button>
                ))}
            </nav>

            <div className="flex flex-wrap items-center gap-1">
                {cameFromBuilder && (
                    <button
                        type="button"
                        onClick={returnToBuilder}
                        className={TOOL}
                    >
                        <Blocks aria-hidden className="size-[18px]" />
                        Builder
                    </button>
                )}
                {history && (
                    <>
                        <button
                            type="button"
                            aria-label="Undo"
                            title="Undo"
                            disabled={!canUndo}
                            onClick={undo}
                            className={TOOL}
                        >
                            <Undo2 aria-hidden className="size-[18px]" />
                        </button>
                        <button
                            type="button"
                            aria-label="Redo"
                            title="Redo"
                            disabled={!canRedo}
                            onClick={redo}
                            className={TOOL}
                        >
                            <Redo2 aria-hidden className="size-[18px]" />
                        </button>
                    </>
                )}
                <a
                    href={NK_SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={TOOL}
                >
                    <CircleHelp aria-hidden className="size-[18px]" />
                    Help
                </a>
                <button
                    type="button"
                    onClick={(): void => setSettingsOpen(true)}
                    className={TOOL}
                >
                    <SettingsIcon aria-hidden className="size-[18px]" />
                    Settings
                </button>
            </div>
            <Settings
                opened={settingsOpen}
                onClose={(): void => setSettingsOpen(false)}
            />
        </header>
    )
}
