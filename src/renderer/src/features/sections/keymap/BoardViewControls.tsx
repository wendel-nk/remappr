// Pattern check: no GoF pattern (-) — rejected — two controls over the existing
// heatmap and live-view stores; presentational.
//
// Right of the layer row: "Show" keymap or heatmap on the board, and a switch
// that lights keys as they're pressed (the classic toolbar's Heatmap and Live
// view buttons).
import useHeatmapStore from '@/stores/heatmapStore'
import useLiveViewStore from '@/stores/liveViewStore'
import { Label, Segmented, Switch } from '../controls'

export function BoardViewControls(): JSX.Element {
    const heatmap = useHeatmapStore((s) => s.enabled)
    const setHeatmap = useHeatmapStore((s) => s.setEnabled)
    const live = useLiveViewStore((s) => s.enabled)
    const setLive = useLiveViewStore((s) => s.setEnabled)

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="inline-flex items-center gap-2.5">
                <Label>Show</Label>
                <Segmented
                    label="Board view"
                    options={[
                        { value: 'keymap', label: 'Keymap' },
                        { value: 'heatmap', label: 'Heatmap' },
                    ]}
                    value={heatmap ? 'heatmap' : 'keymap'}
                    onChange={(v): void => setHeatmap(v === 'heatmap')}
                />
            </span>
            <Switch checked={live} onChange={setLive}>
                Show key presses
            </Switch>
        </div>
    )
}
