// Pattern check: no GoF pattern (-) — rejected — presentational backdrop drawn
// behind the board for the NK65v2 cap style; geometry only, no abstraction.
//
// The NK65v2's frosted case and dark plate, drawn behind the keys when the
// board uses the NK65v2 cap style. Proportions follow the flat lay drawn from
// the Berry NK65v2 product photo (in key units, U): a deeper top bezel with
// the case's band and USB port, thinner sides and bottom.
//
// The plate is the union of the key cells, grown slightly, rather than one
// rectangle: wherever the layout leaves a hole (the NK65v2's blocker beside
// the arrows) the case shows through and meets the bottom bezel, as on the
// real board.
//
// Given the keys' lights (the Lighting page), the plate glows around each key
// in that key's colour, pulsing and cycling with it, as the light from the
// switch LEDs shows between the caps.
import { memo } from 'react'
import { keyLightParts, type KeyLightInput } from '@/features/lighting/engine'
import { NK65_CASE } from './nk65'

const PLATE_GROW = 0.06

interface CellLike {
    x: number
    y: number
    width: number
    height: number
}

function Nk65CaseImpl({
    positions,
    oneU,
    lights,
}: {
    positions: CellLike[]
    oneU: number
    /** Each key's light, by position (null for a dark key). Leave out for an
     *  unlit plate. */
    lights?: ReadonlyArray<KeyLightInput | null> | null
}): JSX.Element | null {
    if (!positions.length) return null
    const u = oneU
    const right = Math.max(...positions.map((p) => p.x + p.width))
    const bottom = Math.max(...positions.map((p) => p.y + p.height))
    const g = PLATE_GROW * u
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0">
            {/* the case */}
            <div
                className="nk65-case absolute"
                style={{
                    left: -NK65_CASE.side * u,
                    top: -NK65_CASE.top * u,
                    width: (right + 2 * NK65_CASE.side) * u,
                    height: (bottom + NK65_CASE.top + NK65_CASE.bottom) * u,
                    borderRadius: 0.32 * u,
                    background: 'var(--nk-case, #D6CCDB)',
                    border: '1px solid var(--nk-case-line, #BDB0C4)',
                    boxShadow:
                        'var(--nk-case-shadow, 0 18px 40px rgba(38, 22, 48, .2), 0 2px 6px rgba(38, 22, 48, .12))',
                }}
            >
                {/* the band across the top bezel */}
                <span
                    className="absolute"
                    style={{
                        left: 0.62 * u,
                        right: 0.62 * u,
                        top: 0.2 * u,
                        height: 0.5 * u,
                        borderRadius: 0.1 * u,
                        background: 'var(--nk-case-band, #E6E1EA)',
                        opacity: 0.7,
                    }}
                />
                {/* the USB-C port, top left */}
                <span
                    className="absolute box-border"
                    style={{
                        left: 1.55 * u,
                        top: 0.35 * u,
                        width: 0.5 * u,
                        height: 0.2 * u,
                        border: `${0.04 * u}px solid var(--nk-case-port, #8C8494)`,
                        borderRadius: 0.1 * u,
                    }}
                />
            </div>
            {/* the plate: one grown cell per key, so holes stay open */}
            <svg
                className="absolute overflow-visible"
                style={{ left: 0, top: 0 }}
                width={right * u}
                height={bottom * u}
            >
                <g fill="var(--nk-plate, #111215)">
                    {positions.map((p, i) => (
                        <rect
                            key={i}
                            x={p.x * u - g}
                            y={p.y * u - g}
                            width={p.width * u + 2 * g - 2}
                            height={p.height * u + 2 * g - 2}
                            // no larger than the overlap with the next cell,
                            // so rounding never nicks the plate between keys
                            rx={g}
                        />
                    ))}
                </g>
            </svg>
            {/* the light through the plate, one grown cell per lit key */}
            {lights &&
                positions.map((p, i) => {
                    const input = lights[i]
                    const light =
                        input &&
                        keyLightParts(
                            input.cfg,
                            input.fx,
                            input.fy,
                            input.idx,
                            false,
                            input.color,
                        )
                    if (!light) return null
                    const pct = Math.round(Math.min(1, light.strength) * 100)
                    return (
                        <span
                            key={i}
                            className={`kl-glow absolute${light.motion.animation ? ' kl-anim' : ''}`}
                            style={{
                                left: p.x * u - g,
                                top: p.y * u - g,
                                width: p.width * u + 2 * g - 2,
                                height: p.height * u + 2 * g - 2,
                                borderRadius: g,
                                background: `color-mix(in oklab, ${light.color} ${pct}%, var(--nk-plate, #111215))`,
                                ...light.motion,
                            }}
                        />
                    )
                })}
        </div>
    )
}

export const Nk65Case = memo(Nk65CaseImpl)
