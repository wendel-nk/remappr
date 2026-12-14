// Pattern check: no GoF pattern (-) — rejected — pure name → CSS background
// mapping for the effect list's previews.
//
// A small square hinting at what each lighting effect looks like, drawn in
// the current colour where the effect uses it. Names come from the
// firmware's effect catalog (QMK/VIA, ZMK) or the demo simulation; anything
// unrecognised shows the plain colour.

const RAINBOW = '#FF4A33, #FFBE00, #49A339, #0099DB, #8A5CF6'

/** CSS colour for a hue (0–360°) at a saturation (0–100%): fully
 *  desaturated reads as white, as the keyboard shows it. */
export function lightColor(hue: number, saturation: number): string {
    const s = Math.max(0, Math.min(100, saturation))
    return `hsl(${hue} ${s}% ${50 + (1 - s / 100) * 45}%)`
}

export function effectSwatch(
    name: string,
    hue: number,
    saturation: number,
): string {
    const n = name.toLowerCase()
    const c = lightColor(hue, saturation)
    const soft = `color-mix(in oklab, ${c} 35%, white)`
    const shifted = (by: number): string =>
        lightColor((hue + by) % 360, saturation)

    if (/^(none|off|disabled?)$/.test(n)) return 'var(--muted)'
    if (
        /rainbow|spectrum|cycle|hue |^hue|pinwheel|spiral|chevron|swirl|wave/.test(
            n,
        )
    ) {
        if (/pinwheel|spiral|swirl/.test(n))
            return `conic-gradient(${RAINBOW}, #FF4A33)`
        if (/out in|beacon/.test(n))
            return `radial-gradient(circle, ${RAINBOW})`
        if (/up down/.test(n)) return `linear-gradient(180deg, ${RAINBOW})`
        if (/chevron/.test(n)) return `linear-gradient(135deg, ${RAINBOW})`
        return `linear-gradient(90deg, ${RAINBOW})`
    }
    if (/gradient/.test(n))
        return `linear-gradient(${/up down/.test(n) ? 180 : 90}deg, ${c}, ${shifted(60)}, ${shifted(120)})`
    if (/breath/.test(n)) return `radial-gradient(circle, ${c}, ${soft})`
    if (/band/.test(n)) return `linear-gradient(90deg, ${soft}, ${c}, ${soft})`
    if (/alpha|mods/.test(n))
        return `linear-gradient(90deg, ${c} 0 60%, ${shifted(180)} 60%)`
    if (
        /rain|pixel|starlight|splash|reactive|nexus|heatmap|digital|flower/.test(
            n,
        )
    )
        return `radial-gradient(circle at 30% 30%, ${c} 0 20%, transparent 21%), radial-gradient(circle at 72% 66%, ${c} 0 20%, transparent 21%), ${soft}`
    return c
}

/** Effect names as the panel lists them: sentence case, with the firmware's
 *  directions spelled out ("Gradient Left Right" → "Gradient left to
 *  right"). */
export function effectLabel(name: string): string {
    const n = name
        .trim()
        .toLowerCase()
        .replace(/\bleft right\b/, 'left to right')
        .replace(/\bup down\b/, 'top to bottom')
        .replace(/\bout in\b/, 'outside in')
    return n.charAt(0).toUpperCase() + n.slice(1)
}

/** The effects people reach for most, listed first (QMK/VIA, ZMK and the
 *  RGBLIGHT and the demo's names): none, solid, breathing, the two
 *  gradients, the full colour cycle, the chevron and the pinwheel. */
const FEATURED = [
    /^(none|off|disabled?)$/,
    /^(solid( colou?r)?|static light)$/,
    /^breath(e|ing)$/,
    /^gradient left right$/,
    /^(gradient( up down)?|static gradient)$/,
    /^(cycle all|spectrum|rainbow( mood)?)$/,
    /chevron/,
    /^(cycle pinwheel|swirl|rainbow swirl)$/,
]

/** Effect indexes in the order the panel lists them: the featured effects
 *  the firmware has, then the rest in its own order. */
export function effectOrder(effects: readonly string[]): number[] {
    const names = effects.map((e) => e.trim().toLowerCase())
    const first: number[] = []
    for (const re of FEATURED) {
        const i = names.findIndex((n, j) => re.test(n) && !first.includes(j))
        if (i >= 0) first.push(i)
    }
    return [
        ...first,
        ...names.map((_, i) => i).filter((i) => !first.includes(i)),
    ]
}
