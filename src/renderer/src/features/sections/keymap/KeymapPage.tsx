// Pattern check: no GoF pattern (-) — rejected — page composition over the
// existing board (KeyboardView) and binding editor; selection state only.
//
// Keymap: the layer row and view controls, the board, and the key editor
// under it, always open. Settings → Workspace still applies: Inspector puts
// the classic editor beside the board, Command drops it for the ⌘K palette.
import { useCallback, useMemo, useState } from 'react'

import KeyboardView from '@/features/keymap/keyboard/KeyboardView'
import type { KeyPosition } from '@/features/keymap/keyboard/PhysicalLayoutCanvas'
import type { EncoderSelection } from '@/features/keymap/keyboard/stage/helpers'
import { usePerKeyPaint } from '@/features/keymap/keyboard/stage/usePerKeyPaint'
import { BindingEditor } from '@/features/keymap/editor/BindingEditor'
import useConnectionStore from '@/stores/connectionStore'
import useKeymapStore from '@/stores/keymapStore'
import useLayerSelectionStore from '@/stores/layerSelectionStore'
import useLightingStore from '@/stores/lightingStore'
import useUserSettingsStore from '@/stores/userSettingsStore'
import { useSaveControls } from '@/layout/toolbar/useSaveControls'
import { useAvailableSections } from '@/layout/shell/sections'
import { BoardFrame } from '../BoardFrame'
import { BoardViewControls } from './BoardViewControls'
import { LayerBar } from './LayerBar'

export function KeymapPage(): JSX.Element {
    const keymap = useKeymapStore((s) => s.keymap)
    const setKeymap = useKeymapStore((s) => s.setKeymap)
    const service = useConnectionStore((s) => s.service)
    const workspace = useUserSettingsStore((s) => s.workspace)
    const { managed, autoSaveActive } = useSaveControls()
    const selectedLayerIndex = useLayerSelectionStore(
        (s) => s.selectedLayerIndex,
    )

    const [selectedKeyPosition, setSelectedKeyPositionRaw] = useState<
        number | undefined
    >(undefined)
    const [selectedEncoder, setSelectedEncoderRaw] = useState<
        EncoderSelection | undefined
    >(undefined)
    const [multiSelection, setMultiSelection] = useState<Set<number>>(
        () => new Set(),
    )
    const [pickerOpen, setPickerOpen] = useState(false)
    const [selectedKeyInfo, setSelectedKeyInfo] = useState<
        KeyPosition | undefined
    >(undefined)

    // A key and an encoder are never selected together; clearing both closes
    // the picker.
    const setSelectedKeyPosition = useCallback(
        (p: number | undefined): void => {
            setSelectedKeyPositionRaw(p)
            if (p !== undefined) setSelectedEncoderRaw(undefined)
            else setPickerOpen(false)
        },
        [],
    )
    const setSelectedEncoder = useCallback(
        (e: EncoderSelection | undefined): void => {
            setSelectedEncoderRaw(e)
            if (e) setSelectedKeyPositionRaw(undefined)
            else setPickerOpen(false)
        },
        [],
    )

    const layerIndex = useMemo(() => {
        if (!keymap || keymap.layers.length === 0) return 0
        return Math.min(
            Math.max(0, selectedLayerIndex),
            keymap.layers.length - 1,
        )
    }, [keymap, selectedLayerIndex])
    const keyCount = keymap?.layers[layerIndex]?.keys.length ?? 0
    const layerName = keymap?.layers[layerIndex]?.name || String(layerIndex)
    // The board shows the keyboard's per-key colours here too.
    const paint = usePerKeyPaint(service, keyCount)

    // How the key editor's changes reach the keyboard, for its hint.
    const saveHint = service?.capabilities.demo
        ? 'Changes aren’t saved in the demo.'
        : !managed || autoSaveActive
          ? 'Changes save to the keyboard as you make them.'
          : 'Save to keyboard when you’re done.'
    // The key editor is always open under the board, so the stage's floating
    // "selected key" card (shown while the picker is closed) never appears.
    const alwaysOpen = workspace !== 'inspector' && workspace !== 'command'
    // The board shows the keyboard as it's lit, like the Lighting page's
    // preview, while its lighting is on. A keyboard without lighting controls
    // (none, or none it can change live) stays unlit, not simulated.
    const hasLighting = useAvailableSections().some((s) => s.id === 'lighting')
    const lightingOn = useLightingStore((s) => s.device?.enabled === true)

    const board = (
        <>
            <BoardFrame>
                <KeyboardView
                    keymap={keymap}
                    selectedKeyPosition={selectedKeyPosition}
                    setSelectedKeyPosition={setSelectedKeyPosition}
                    selectedEncoder={selectedEncoder}
                    setSelectedEncoder={setSelectedEncoder}
                    multiSelection={multiSelection}
                    setMultiSelection={setMultiSelection}
                    workspace={workspace}
                    pickerOpen={alwaysOpen || pickerOpen}
                    setPickerOpen={setPickerOpen}
                    onSelectedKeyInfoChange={setSelectedKeyInfo}
                    paint={paint}
                    stageBadges={false}
                    fixedView
                    lightPlate={hasLighting && lightingOn}
                />
            </BoardFrame>
            <p className="m-0 text-center text-[13px] leading-5 text-muted-foreground">
                Showing the {layerName} layer. Click any key to change what it
                does.
            </p>
        </>
    )

    const editorProps = {
        keymap,
        setKeymap,
        selectedKeyPosition,
        setSelectedKeyPosition,
        selectedEncoder,
        setSelectedEncoder,
        pickerOpen,
        setPickerOpen,
        selectedKeyInfo,
    }

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <LayerBar />
                <BoardViewControls />
            </div>
            {workspace === 'inspector' ? (
                <div className="flex flex-wrap items-start gap-6">
                    <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
                        {board}
                    </div>
                    <BindingEditor variant="panel" {...editorProps} />
                </div>
            ) : (
                <>
                    {board}
                    {alwaysOpen && (
                        <BindingEditor
                            variant="editor"
                            hint={saveHint}
                            {...editorProps}
                        />
                    )}
                </>
            )}
        </>
    )
}
