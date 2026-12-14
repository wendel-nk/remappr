// Pattern check: no GoF pattern (-) — rejected — a lookup from a few sentinel
// glyphs to Lucide icons; no abstraction or polymorphic family.
//
// Some key glyphs render badly as text: the space symbol (U+2294/U+2423) falls
// back to a font with off metrics, breaking cap layout, and the media keys'
// labels are colour emoji (⏯️ 🔊 🔆…), drawn dimensional and coloured instead
// of in the legend's own colour and weight. For those we render a flat Lucide
// icon instead, sized in `em` so it scales with the legend font-size.

import type { LucideIcon } from 'lucide-react'
import {
    Pause,
    Play,
    Space,
    Sun,
    SunDim,
    Volume1,
    Volume2,
    VolumeX,
} from 'lucide-react'

/** Sentinel the abbreviation table emits for the Space key (see keyAbbreviations). */
export const SPACE_GLYPH = '⊔'

const ICON_STYLE = { width: '1.05em', height: '1.05em' }

// The media keys' emoji labels (catalog hid-pages/overrides.json), by glyph
// with any emoji variation selector stripped.
const EMOJI_ICONS: Readonly<Record<string, [LucideIcon, string]>> = {
    '🔇': [VolumeX, 'Mute'],
    '🔊': [Volume2, 'Volume up'],
    '🔉': [Volume1, 'Volume down'],
    '🔆': [Sun, 'Brightness up'],
    '🔅': [SunDim, 'Brightness down'],
}

/** Render a key glyph: substitutes a flat Lucide icon for known-bad text
 *  glyphs, otherwise returns the value untouched (string or existing node). */
export function glyphNode(value: React.ReactNode): React.ReactNode {
    if (value === SPACE_GLYPH) {
        return <Space aria-label="Space" strokeWidth={2.5} style={ICON_STYLE} />
    }
    if (typeof value !== 'string') return value
    const bare = value.replace(/\uFE0F/g, '')
    if (bare === '⏯') {
        return (
            <span aria-label="Play / pause" className="inline-flex">
                <Play strokeWidth={2.5} style={ICON_STYLE} />
                <Pause strokeWidth={2.5} style={ICON_STYLE} />
            </span>
        )
    }
    const hit = EMOJI_ICONS[bare]
    if (hit) {
        const [Icon, label] = hit
        return <Icon aria-label={label} strokeWidth={2.5} style={ICON_STYLE} />
    }
    return value
}
