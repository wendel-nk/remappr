// Pattern check: no GoF pattern (-) — rejected — page composition over the
// existing board, key-test, heatmap and load-stats stores; no abstraction.
//
// Test: the classic toolbar's Key test, Heatmap and Typing load on a page of
// their own. Key test runs only while this page is open; the heatmap setting
// is put back as it was on leaving, so the Keymap page's Show switch keeps
// the user's choice.
import { lazy, useEffect, useRef, useState } from 'react'
import { BarChart3 } from 'lucide-react'

import { MountOnDemand } from '@/components/MountOnDemand'
import { useFeatureAvailable } from '@/features/firmware/useFeatureAvailable'
import KeyboardView from '@/features/keymap/keyboard/KeyboardView'
import { usePerKeyPaint } from '@/features/keymap/keyboard/stage/usePerKeyPaint'
import useConnectionStore from '@/stores/connectionStore'
import useHeatmapStore from '@/stores/heatmapStore'
import useKeymapStore from '@/stores/keymapStore'
import useKeyTestStore from '@/stores/keyTestStore'
import useLoadStatsStore from '@/stores/loadStatsStore'
import { BoardFrame } from '../BoardFrame'
import { Segmented } from '../controls'
import { BUTTON_SECONDARY, PAGE_LEDE, PAGE_TITLE } from '../styles'

const LoadStatsModal = lazy(() =>
    import('@/features/keymap/keyboard/LoadStatsModal').then((m) => ({
        default: m.LoadStatsModal,
    })),
)

type Mode = 'keytest' | 'heatmap'
const NO_KEYS: Set<number> = new Set()
const noop = (): void => {}

export function TestPage(): JSX.Element {
    const keymap = useKeymapStore((s) => s.keymap)
    const service = useConnectionStore((s) => s.service)
    // Key test reads the hardware switch matrix; without it, it would only
    // repeat what Show key presses already does, so it's offered only then.
    const keyTestAvailable = useFeatureAvailable('keyTest')
    const setKeyTest = useKeyTestStore((s) => s.setActive)
    const setHeatmap = useHeatmapStore((s) => s.setEnabled)
    const loadOpen = useLoadStatsStore((s) => s.open)
    const setLoadOpen = useLoadStatsStore((s) => s.setOpen)
    const [mode, setMode] = useState<Mode>(
        keyTestAvailable ? 'keytest' : 'heatmap',
    )
    const shown: Mode = keyTestAvailable ? mode : 'heatmap'

    useEffect(() => {
        setKeyTest(shown === 'keytest')
        setHeatmap(shown === 'heatmap')
    }, [shown, setKeyTest, setHeatmap])

    // Leaving the page ends the key test and restores the heatmap setting.
    const heatmapBefore = useRef(useHeatmapStore.getState().enabled)
    useEffect(() => {
        const before = heatmapBefore.current
        return (): void => {
            useKeyTestStore.getState().setActive(false)
            useHeatmapStore.getState().setEnabled(before)
        }
    }, [])

    const keyCount = keymap?.layers[0]?.keys.length ?? 0
    const paint = usePerKeyPaint(service, keyCount)

    return (
        <>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                <div>
                    <h2 className={PAGE_TITLE}>Test</h2>
                    <p className={PAGE_LEDE}>
                        {shown === 'keytest'
                            ? 'Press every key on your keyboard. Each one is marked on the board once it registers, so a key that never lights up needs a look.'
                            : 'Keys warm up the more you press them while the configurator is open. Typing load breaks it down by finger and hand.'}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {keyTestAvailable && (
                        <Segmented
                            label="Test"
                            options={[
                                { value: 'keytest', label: 'Key test' },
                                { value: 'heatmap', label: 'Heatmap' },
                            ]}
                            value={shown}
                            onChange={setMode}
                        />
                    )}
                    <button
                        type="button"
                        onClick={(): void => setLoadOpen(true)}
                        className={BUTTON_SECONDARY}
                    >
                        <BarChart3 aria-hidden />
                        Typing load
                    </button>
                </div>
            </div>
            <BoardFrame>
                <KeyboardView
                    keymap={keymap}
                    selectedKeyPosition={undefined}
                    setSelectedKeyPosition={noop}
                    multiSelection={NO_KEYS}
                    setMultiSelection={noop}
                    workspace="workbench"
                    paint={paint}
                    suppressPicker
                    stageBadges={false}
                    fixedView
                    editBindings={false}
                />
            </BoardFrame>
            <MountOnDemand when={loadOpen}>
                <LoadStatsModal
                    opened={loadOpen}
                    onClose={(): void => setLoadOpen(false)}
                />
            </MountOnDemand>
        </>
    )
}
