// Pattern check: no GoF pattern (-) — rejected — a lookup table plus one pure
// pass over the key groups; data in, data out.
//
// What the key picker writes on its keys where that differs from the keyboard's
// own caps. The board is drawn after the real keycaps, icons and all; in the
// picker, where people look a key up by name, these keys carry their name
// instead (Riley's configurator review, #9 to #13 and #17 to #19). Alt and Win also
// get a second key under their Mac names: the same key, since the computer
// decides whether it is Alt or Option.
import { HID_USAGE_BY_CANONICAL } from '@firmware/catalog/entries'
import type { CatalogEntry } from '@firmware/catalog/types'
import type { IconName } from '@/features/keymap/keyboard/nk65/nk65'
import type { KeyGroup, KeyGroupSection } from '@/lib/keymap/nkKeyGroups'

/** A picker key's own printing: a word, under an icon on the modifiers. */
export interface PickerFace {
    word: string
    icon?: IconName
}

/** A catalog key as the picker shows it. */
export interface PickerEntry extends CatalogEntry {
    face?: PickerFace
}

export interface PickerGroup extends Omit<KeyGroup, 'sections'> {
    sections: (Omit<KeyGroupSection, 'entries'> & {
        entries: PickerEntry[]
    })[]
}

const KEYBOARD_PAGE = 0x07

/** Keys that show their name instead of the caps' icon, by HID usage id. */
const NAMED: Readonly<Record<number, string>> = {
    0x29: 'ESC',
    0x4c: 'DEL',
    0x65: 'APP',
    0x4b: 'PG UP',
    0x4e: 'PG DN',
}

const ALT = new Set([0xe2, 0xe6])
const GUI = new Set([0xe3, 0xe7])

function keyboardUsageOf(entry: CatalogEntry): number | undefined {
    const usage = HID_USAGE_BY_CANONICAL.get(entry.id)
    return usage?.page === KEYBOARD_PAGE ? usage.usage : undefined
}

/** A key as the picker shows it, with its Mac twin after it if it has one. */
function facesOf(entry: CatalogEntry): PickerEntry[] {
    const id = keyboardUsageOf(entry)
    if (id === undefined) return [entry]
    if (NAMED[id]) return [{ ...entry, face: { word: NAMED[id] } }]
    const side = id >= 0xe4 ? 'Right' : 'Left'
    if (ALT.has(id))
        return [
            entry,
            {
                ...entry,
                label: 'Option',
                name: `${side} Option`,
                aliases: ['Opt'],
                notes: 'The same key as Alt. A Mac reads it as Option.',
                face: { word: 'Option', icon: 'alt' },
            },
        ]
    if (GUI.has(id))
        return [
            {
                ...entry,
                label: 'Win',
                name: `${side} Win`,
                // The catalog's own names stay searchable.
                aliases: [
                    ...new Set([
                        'Windows',
                        'Super',
                        entry.label,
                        entry.name,
                        ...(entry.aliases ?? []),
                    ]),
                ],
                face: { word: 'Win', icon: 'super' },
            },
            {
                ...entry,
                label: 'Command',
                name: `${side} Command`,
                aliases: ['Cmd'],
                notes: 'The same key as Win. A Mac reads it as Command.',
                face: { word: 'Command', icon: 'cmd' },
            },
        ]
    return [entry]
}

/** The key editor's groups with the picker's own printing on their keys. */
export function withPickerFaces(groups: readonly KeyGroup[]): PickerGroup[] {
    return groups.map((g) => ({
        ...g,
        sections: g.sections.map((section) => ({
            ...section,
            entries: section.entries.flatMap(facesOf),
        })),
    }))
}
