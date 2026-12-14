// Pattern check: no GoF pattern (-) — rejected — presentational header block.
//
// The key editor's "Selected key" block: the key drawn as it sits on the
// board, its name and the layer being edited.
import { KeyButton } from '@/features/keymap/keyboard/KeyButton'
import type { KeyPosition } from '@/features/keymap/keyboard/PhysicalLayoutCanvas'
import type { EncoderSelection } from '@/features/keymap/keyboard/stage/helpers'
import { LABEL } from '@/features/sections/styles'

const U = 58
/** Wide keys are drawn no wider than this (a space bar would fill the row). */
const MAX_WIDTH_U = 2.25

/** A readable name for the key's binding: "Q" rather than HID's "q and Q". */
function keyTitle(info: KeyPosition): string {
    const long = info.valueTitle?.trim()
    if (long) {
        const pair = /^(\S+) and (\S+)$/.exec(long)
        if (pair) return pair[1].length === 1 ? pair[1].toUpperCase() : pair[1]
        return long
    }
    return info.tapText?.trim() || info.header?.trim() || 'Key'
}

export function SelectedKeySummary({
    info,
    encoder,
    layerName,
}: {
    info?: KeyPosition
    encoder?: EncoderSelection
    layerName: string
}): JSX.Element {
    const selected = !!info || !!encoder
    const title = encoder
        ? `Encoder ${encoder.slot + 1}, ${encoder.dir === 'cw' ? 'clockwise' : 'counter-clockwise'}`
        : info
          ? keyTitle(info)
          : 'None'
    const width = Math.min(info?.width ?? 1, MAX_WIDTH_U)

    return (
        <div className="flex min-w-0 items-center gap-4">
            {info && !encoder ? (
                <div
                    aria-hidden
                    className="relative shrink-0"
                    style={{ width: width * U, height: U }}
                >
                    <KeyButton
                        {...info}
                        width={width}
                        height={1}
                        oneU={U}
                        selected
                        showHeaderTag={false}
                        showCategoryDot={false}
                    />
                </div>
            ) : (
                <span
                    aria-hidden
                    className="shrink-0 border-2 border-dashed border-border"
                    style={{ width: U, height: U }}
                />
            )}
            <div className="min-w-0">
                <div className={LABEL}>Selected key</div>
                <div className="text-[22px] font-bold leading-7">
                    {title}{' '}
                    {selected && (
                        <span className="text-[13px] font-medium text-muted-foreground">
                            on the {layerName} layer
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
}
