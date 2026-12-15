// pattern-check: skip — RGB bottom-sheet shell; section switch + reuse of existing control panels
//
// Board-visible RGB lighting sheet, docked below the keyboard (like the keycode/
// behaviour picker) and toggled by the Header Lightbulb via rgbSheetStore. Because
// the board stays visible, the on-screen glow previews edits live. Sections:
//   • Backlight        — global effect (DeviceRgbControls / SimulationPanel)
//   • Per-key RGB      — select key(s) on the board, then colour them
//   • Mix RGB          — 2-zone timeline (placeholder, not yet implemented)
//   • Underglow        — capability-driven ZMK Studio lighting
//   • Indicator Light  — caps/layer indicators (placeholder)
//   • Advanced         — raw Mix-region + Indicator byte editors (power users)
import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, Save, X } from 'lucide-react'
import { toast } from 'sonner'

import useConnectionStore from '@/stores/connectionStore'
import useRgbSheetStore from '@/stores/rgbSheetStore'
import useRgbEffectStore from '@/stores/rgbEffectStore'
import { Button } from '@/ui/button'
import { Card, CardContent } from '@/ui/card'
import { cn } from '@/lib/cn'
import {
    BUTTON_PRIMARY,
    BUTTON_SECONDARY,
    FOCUS,
    PANEL,
} from '@/features/sections/styles'

import type { PaintApi } from '@/features/keymap/keyboard/stage/usePerKeyPaint'
import {
    DeviceRgbControls,
    type DeviceRgbControlsHandle,
} from './DeviceRgbControls'
import { SimulationPanel } from './SimulationPanel'
import { IndicatorPanel } from './IndicatorPanel'
import { ComingSoon } from './ComingSoonSection'
import { PerKeyColorEditor } from './PerKeyColorEditor'
import { AdvancedPanels } from './AdvancedRgbPanels'
import { RgbSheetNav } from './RgbSheetNav'
import { sectionsForRgb } from './rgbSheetSections'
import { RgbLookContext } from './rgbLook'

interface Props {
    paint: PaintApi
    selectedKeyPosition: number | undefined
    multiSelection: Set<number>
    onClose?: () => void
    /** `sheet` (default): the classic bottom sheet with a close button.
     *  `panel`: the NovelKeys Lighting page's side panel — zone tabs on top,
     *  Save and Undo along the bottom, no close. */
    variant?: 'sheet' | 'panel'
}

export function RgbSheet({
    paint,
    selectedKeyPosition,
    multiSelection,
    onClose,
    variant = 'sheet',
}: Props): JSX.Element {
    const rgb = useConnectionStore((s) => s.service?.rgb)
    const section = useRgbSheetStore((s) => s.section)
    const setSection = useRgbSheetStore((s) => s.setSection)
    const setCachedEffect = useRgbEffectStore((s) => s.setEffect)
    const setBaseline = useRgbEffectStore((s) => s.setBaseline)
    const markSaved = useRgbEffectStore((s) => s.markSaved)
    const controlsRef = useRef<DeviceRgbControlsHandle>(null)
    const [pendingState, setPendingState] = useState<{
        source: NonNullable<typeof rgb>
        value: boolean
    } | null>(null)
    const [busy, setBusy] = useState(false)

    // The Lighting page's panel leaves out Mix, which is still a placeholder.
    const sections = useMemo(
        () =>
            sectionsForRgb(rgb).filter(
                ({ id }) => variant !== 'panel' || id !== 'mix',
            ),
        [rgb, variant],
    )
    const activeSection = sections.some((s) => s.id === section)
        ? section
        : (sections[0]?.id ?? 'backlight')
    const tracksPending = !!rgb?.hasPendingChanges
    const pending =
        pendingState && pendingState.source === rgb
            ? pendingState.value
            : (rgb?.hasPendingChanges?.() ?? true)

    useEffect(() => {
        if (!rgb) return
        const report = (value: boolean): void =>
            setPendingState({ source: rgb, value })
        const off = rgb.onPendingChangesChanged?.(report)
        void rgb
            .refreshPendingChanges?.()
            .then(report)
            .catch((error) =>
                console.warn('RGB pending-state read failed', error),
            )
        return off
    }, [rgb])

    const save = async (): Promise<void> => {
        if (!rgb || busy) return
        setBusy(true)
        try {
            await controlsRef.current?.flushPreview()
            await rgb.save()
            // What's saved on the keyboard is now what Undo changes returns to.
            markSaved()
            setPendingState({ source: rgb, value: false })
            toast.success('RGB settings saved to keyboard')
        } catch (error) {
            const detail =
                error instanceof Error ? error.message : String(error)
            toast.error(`Save failed: ${detail}`)
            console.error(error)
        } finally {
            setBusy(false)
        }
    }

    const discard = async (): Promise<void> => {
        if (!rgb?.discard || busy) return
        setBusy(true)
        try {
            await controlsRef.current?.cancelPreview()
            const restored =
                (await rgb.discard()) ??
                (rgb.getEffect ? await rgb.getEffect() : null)
            if (restored) {
                setCachedEffect(restored)
                // Discard returns the saved lighting: keep it as the snapshot.
                setBaseline(restored)
            }
            setPendingState({ source: rgb, value: false })
            toast.success('RGB preview discarded')
        } catch (error) {
            const detail =
                error instanceof Error ? error.message : String(error)
            toast.error(`Discard failed: ${detail}`)
            console.error(error)
        } finally {
            setBusy(false)
        }
    }

    const body = (
        <>
            {activeSection === 'backlight' &&
                (rgb ? (
                    <DeviceRgbControls
                        ref={controlsRef}
                        rgb={rgb}
                        busy={busy}
                    />
                ) : (
                    <SimulationPanel />
                ))}
            {activeSection === 'perkey' && (
                <PerKeyColorEditor
                    paint={paint}
                    selectedKeyPosition={selectedKeyPosition}
                    multiSelection={multiSelection}
                />
            )}
            {activeSection === 'mix' && (
                <ComingSoon
                    title="Mix RGB"
                    note="Split the keyboard into two zones, each with its own looping effect timeline. Coming soon."
                />
            )}
            {activeSection === 'underglow' &&
                (rgb ? (
                    <DeviceRgbControls
                        ref={controlsRef}
                        rgb={rgb}
                        busy={busy}
                    />
                ) : (
                    <ComingSoon
                        title="Underglow"
                        note="RGB underglow is not exposed by this firmware build."
                    />
                ))}
            {activeSection === 'indicator' &&
                (rgb ? (
                    <IndicatorPanel rgb={rgb} />
                ) : (
                    <ComingSoon
                        title="Indicator Light"
                        note="Connect a keyboard to edit its OS-lock indicators."
                    />
                ))}
            {activeSection === 'advanced' && <AdvancedPanels />}
        </>
    )

    if (variant === 'panel') {
        const quiet = busy || (tracksPending && !pending)
        return (
            <aside
                aria-label="Lighting settings"
                className={`flex flex-col ${PANEL}`}
            >
                <div
                    role="group"
                    aria-label="Lighting zone"
                    className="flex flex-wrap border-b border-border"
                >
                    {sections.map(({ id, short }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={activeSection === id}
                            onClick={(): void => setSection(id)}
                            className={cn(
                                'min-h-12 flex-[1_1_0] whitespace-nowrap px-2.5 text-[13px] font-bold uppercase transition-colors',
                                activeSection === id
                                    ? 'text-foreground shadow-[inset_0_-3px_0_var(--nk-flag)]'
                                    : 'text-muted-foreground hover:text-foreground',
                                FOCUS,
                            )}
                        >
                            {short}
                        </button>
                    ))}
                </div>
                <RgbLookContext.Provider value="nk">
                    <div className="flex flex-col gap-5 p-5">{body}</div>
                </RgbLookContext.Provider>
                {rgb && (
                    <div className="mt-auto flex flex-wrap gap-2.5 border-t border-border px-5 py-4">
                        <button
                            type="button"
                            disabled={quiet}
                            onClick={(): void => void save()}
                            className={`${BUTTON_PRIMARY} flex-[1_1_180px]`}
                        >
                            Save to keyboard
                        </button>
                        {/* ZMK only (rgb.discard): the firmware's own preview
                            discard. Backlight and underglow carry their own
                            Undo changes (the snapshot write), so it's hidden
                            there to avoid two buttons with one label. After
                            a snapshot Undo, ZMK may still report pending
                            changes (the write is a preview), so Save stays
                            enabled until the user saves or discards. */}
                        {rgb.discard &&
                            activeSection !== 'backlight' &&
                            activeSection !== 'underglow' && (
                                <button
                                    type="button"
                                    disabled={quiet}
                                    onClick={(): void => void discard()}
                                    className={BUTTON_SECONDARY}
                                >
                                    Undo changes
                                </button>
                            )}
                    </div>
                )}
            </aside>
        )
    }

    return (
        <div className="p-2 w-full">
            <Card className="relative">
                <CardContent className="p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <RgbSheetNav
                            activeSection={activeSection}
                            setSection={setSection}
                            sections={sections}
                        />
                        <div className="ml-auto flex items-center gap-1.5">
                            {rgb && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="flex items-center gap-1.5"
                                    disabled={
                                        busy || (tracksPending && !pending)
                                    }
                                    onClick={(): void => void save()}
                                >
                                    <Save className="size-3.5" />
                                    Save
                                </Button>
                            )}
                            {rgb?.discard && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="flex items-center gap-1.5"
                                    disabled={
                                        busy || (tracksPending && !pending)
                                    }
                                    onClick={(): void => void discard()}
                                >
                                    <RotateCcw className="size-3.5" />
                                    Discard
                                </Button>
                            )}
                            {onClose && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0"
                                    onClick={onClose}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Native overflow (not radix ScrollArea): a max-height-only
                        radix Root has no definite height for its h-full viewport,
                        so tall content was clipped with no scrollbar. */}
                    <div className="max-h-[40vh] overflow-y-auto pr-2">
                        {body}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
