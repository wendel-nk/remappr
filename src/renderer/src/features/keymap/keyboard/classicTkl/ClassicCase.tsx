// Pattern check: no GoF pattern (-) — rejected — presentational backdrop drawn
// behind the board for a Classic TKL in its stock caps; geometry only, no
// abstraction.
//
// The Classic TKL's beige case, drawn behind the keys. Proportions follow the
// flat lay drawn from the Classic TKL product photo (in key units, U): a deep
// top bezel carrying the yellow CLASSIC-TKL badge, thin sides and bottom.
//
// The plate shows only around each cluster of keys (the F-row groups, the
// main block, the nav cluster, the arrows): the case shows between them, as
// on the real board. The yellow light bar sits in the hole between the nav
// cluster and the arrows.
//
// Given the keys' lights (the Lighting page), the plate glows around each key
// in that key's colour, as on the NK65v2 case.
import { memo } from 'react'
import { keyLightParts, type KeyLightInput } from '@/features/lighting/engine'
import {
    CLASSIC_CASE,
    CLASSIC_LEGEND_FONT,
    CLASSIC_WELL_GROW,
    classicLightBar,
    classicWells,
} from './classicTkl'

const WELL = 'var(--nk-classic-well, #241C13)'

interface CellLike {
    x: number
    y: number
    width: number
    height: number
}

function ClassicCaseImpl({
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
    const e = CLASSIC_WELL_GROW * u
    const bar = classicLightBar(positions)
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0">
            {/* the case */}
            <div
                className="nk-classic-case absolute"
                style={{
                    left: -CLASSIC_CASE.side * u,
                    top: -CLASSIC_CASE.top * u,
                    width: (right + 2 * CLASSIC_CASE.side) * u,
                    height:
                        (bottom + CLASSIC_CASE.top + CLASSIC_CASE.bottom) * u,
                    borderRadius: 0.4 * u,
                    background: 'var(--nk-classic-case, #D3C9B0)',
                    border: '1px solid var(--nk-classic-case-line, #B8AE96)',
                    boxShadow:
                        'var(--nk-classic-case-shadow, 0 18px 40px rgba(64, 52, 24, .2), 0 2px 6px rgba(64, 52, 24, .12))',
                }}
            >
                {/* the badge, top left over Esc */}
                <span
                    className="absolute box-border flex items-center justify-center"
                    style={{
                        left: CLASSIC_CASE.side * u,
                        top: (CLASSIC_CASE.top - 0.644) * u,
                        width: 1.63 * u,
                        height: 0.357 * u,
                        background: 'var(--nk-classic-badge, #FBD14B)',
                        border: '1px solid var(--nk-classic-badge-line, #D9A93F)',
                        borderRadius: 0.07 * u,
                        color: 'var(--nk-classic-badge-ink, #FFF8E1)',
                        fontFamily: CLASSIC_LEGEND_FONT,
                        fontWeight: 800,
                        fontStyle: 'italic',
                        fontSize: 0.19 * u,
                        letterSpacing: '.05em',
                        lineHeight: 1,
                        whiteSpace: 'nowrap',
                    }}
                >
                    CLASSIC-TKL
                </span>
            </div>
            {/* the plate: one dark well per cluster of keys */}
            <svg
                className="absolute overflow-visible"
                style={{ left: 0, top: 0 }}
                width={right * u}
                height={bottom * u}
            >
                <g fill={WELL}>
                    {classicWells(positions).map((r, i) => (
                        <rect
                            key={i}
                            x={r.x * u - e}
                            y={r.y * u - e}
                            width={r.width * u + 2 * e}
                            height={r.height * u + 2 * e}
                            rx={0.07 * u}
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
                                left: p.x * u - e,
                                top: p.y * u - e,
                                width: p.width * u + 2 * e,
                                height: p.height * u + 2 * e,
                                borderRadius: 0.07 * u,
                                background: `color-mix(in oklab, ${light.color} ${pct}%, ${WELL})`,
                                ...light.motion,
                            }}
                        />
                    )
                })}
            {/* the light bar, with its dark slot */}
            {bar && (
                <span
                    className="absolute box-border"
                    style={{
                        left: bar.x * u,
                        top: bar.y * u,
                        width: bar.width * u,
                        height: bar.height * u,
                        padding: `${0.05 * u}px ${0.08 * u}px`,
                        background: 'var(--nk-classic-bar, #F2B33D)',
                        border: '1px solid var(--nk-classic-bar-line, #C98F2C)',
                        borderRadius: 0.1 * u,
                    }}
                >
                    <span
                        className="block h-full"
                        style={{
                            borderRadius: 0.04 * u,
                            background: 'var(--nk-classic-slot, #4F4640)',
                        }}
                    />
                </span>
            )}
        </div>
    )
}

export const ClassicCase = memo(ClassicCaseImpl)
