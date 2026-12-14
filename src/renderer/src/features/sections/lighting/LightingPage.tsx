// Pattern check: no GoF pattern (-) — rejected — page composition over the
// existing board and RGB sheet (in its panel variant); selection state only.
//
// Lighting: the board as a live preview on the left, the lighting controls
// (the classic RGB sheet's sections as zone tabs) on the right. Keys on the
// board select for Per-key colours; nothing here edits the keymap.
import { useMemo, useState } from 'react'

import KeyboardView from '@/features/keymap/keyboard/KeyboardView'
import { usePerKeyPaint } from '@/features/keymap/keyboard/stage/usePerKeyPaint'
import { RgbSheet } from '@/features/firmware/RgbSettingsModal/RgbSheet'
import { effectLabel } from '@/features/firmware/RgbSettingsModal/effectSwatch'
import useConnectionStore from '@/stores/connectionStore'
import useLightingCatalogStore from '@/stores/lightingCatalogStore'
import useLightingStore from '@/stores/lightingStore'
import useRgbEffectStore from '@/stores/rgbEffectStore'
import useKeymapStore from '@/stores/keymapStore'
import useLayerSelectionStore from '@/stores/layerSelectionStore'
import useRgbSheetStore from '@/stores/rgbSheetStore'
import { BoardFrame } from '../BoardFrame'
import { Label } from '../controls'

const NO_KEYS: Set<number> = new Set()

/** "Breathing · 80% brightness": the effect the preview shows, from the
 *  keyboard's lighting (or the demo's simulation without one). */
function useLightingSummary(): string | null {
    const rgb = useConnectionStore((s) => s.service?.rgb)
    const effect = useRgbEffectStore((s) => s.effect)
    const boardCatalog = useLightingCatalogStore((s) => s.catalog)
    const simEffect = useLightingStore((s) => s.effect)
    const simBright = useLightingStore((s) => s.bright)
    if (!rgb) return `${effectLabel(simEffect)} · ${simBright}% brightness`
    // The same catalog choice as the controls (DeviceRgbControls).
    const cat =
        boardCatalog && boardCatalog.kind === rgb.effectCatalog?.kind
            ? boardCatalog
            : (rgb.effectCatalog ?? boardCatalog ?? null)
    const name = effect && cat?.effects[effect.mode]
    if (!effect || !name) return null
    if (effect.enabled === false) return 'Lighting off'
    return `${effectLabel(name)} · ${Math.round((effect.brightness / 255) * 100)}% brightness`
}

export function LightingPage(): JSX.Element {
    const keymap = useKeymapStore((s) => s.keymap)
    const service = useConnectionStore((s) => s.service)
    const deviceName = useConnectionStore((s) => s.deviceName)
    const selectedLayerIndex = useLayerSelectionStore(
        (s) => s.selectedLayerIndex,
    )
    const perKey = useRgbSheetStore((s) => s.section) === 'perkey'

    const [selectedKeyPosition, setSelectedKeyPosition] = useState<
        number | undefined
    >(undefined)
    const [multiSelection, setMultiSelection] = useState<Set<number>>(
        () => new Set(),
    )

    const keyCount = useMemo(() => {
        if (!keymap || keymap.layers.length === 0) return 0
        const li = Math.min(
            Math.max(0, selectedLayerIndex),
            keymap.layers.length - 1,
        )
        return keymap.layers[li]?.keys.length ?? 0
    }, [keymap, selectedLayerIndex])
    const paint = usePerKeyPaint(service, keyCount)
    const name =
        deviceName?.trim() || service?.deviceInfo.name?.trim() || 'keyboard'
    const summary = useLightingSummary()

    return (
        <div className="flex flex-wrap items-start gap-6">
            <section
                aria-label="Preview"
                className="flex min-w-0 flex-[999_1_560px] flex-col gap-4"
            >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                    <Label>Preview</Label>
                    {summary && (
                        <div className="text-[14px] font-semibold">
                            {summary}
                        </div>
                    )}
                </div>
                <BoardFrame maxWidth={940}>
                    <KeyboardView
                        keymap={keymap}
                        selectedKeyPosition={
                            perKey ? selectedKeyPosition : undefined
                        }
                        setSelectedKeyPosition={setSelectedKeyPosition}
                        multiSelection={perKey ? multiSelection : NO_KEYS}
                        setMultiSelection={setMultiSelection}
                        workspace="workbench"
                        paint={paint}
                        suppressPicker
                        stageBadges={false}
                        fixedView
                        lightPlate
                        editBindings={false}
                    />
                </BoardFrame>
                <p className="m-0 text-center text-[13px] leading-5 text-muted-foreground">
                    {perKey
                        ? 'Click keys to pick them, then choose their colour. Shift-click picks a run of keys.'
                        : `This is how your ${name} lights up. Save to keep it on the keyboard.`}
                </p>
            </section>
            <div className="min-w-0 max-w-[440px] flex-[1_1_400px]">
                <RgbSheet
                    variant="panel"
                    paint={paint}
                    selectedKeyPosition={selectedKeyPosition}
                    multiSelection={multiSelection}
                />
            </div>
        </div>
    )
}
