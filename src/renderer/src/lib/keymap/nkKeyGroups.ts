// Pattern check: no GoF pattern (-) — rejected — a pure regrouping of the
// firmware's catalog pages into the key editor's tabs; data in, data out.
//
// The NovelKeys key editor sorts keys the way people look for them (Basic,
// Media, Lighting, Layers, Macros, Special) instead of by HID page. Modifiers,
// Navigation and F-keys are sub-sections of Basic, not tabs of their own
// (Riley's configurator review, #20 to #22). Every catalog entry lands in exactly one group:
// anything not placed below goes to Special, under its page's name.
import { HID_USAGE_BY_CANONICAL } from '@firmware/catalog/entries'
import type { CatalogEntry, CatalogPage } from '@firmware/catalog/types'
import { hidUsagePageAndIdFromUsage } from '@/lib/actions/hidUsages'

export interface KeyGroupSection {
    title: string
    /** The sub-section of the tab this one is part of, if any: Left and Right
     *  are both within Modifiers. Parts of one are always next to each other. */
    within?: string
    entries: CatalogEntry[]
}

export interface KeyGroup {
    id: KeyGroupId
    name: string
    sections: KeyGroupSection[]
}

export type KeyGroupId =
    | 'basic'
    | 'media'
    | 'lighting'
    | 'layers'
    | 'macros'
    | 'special'

type Place = readonly [KeyGroupId, string]

/** Tabs in order, each with its sections in order. A section not listed
 *  here (a page name under Special) follows the listed ones. */
const GROUPS: readonly { id: KeyGroupId; name: string; order: string[] }[] = [
    {
        id: 'basic',
        name: 'Basic',
        order: [
            'Letters',
            'Numbers & symbols',
            'Editing & space',
            'Keypad',
            'Left',
            'Right',
            'Arrows',
            'Home, End & paging',
            'Mouse',
            'F1–F12',
            'F13–F24',
            'Print Screen, Scroll Lock & Pause',
        ],
    },
    {
        id: 'media',
        name: 'Media',
        order: [
            'Playback & volume',
            'Keyboard mute & volume',
            'Media',
            'Audio',
            'More media & system controls',
        ],
    },
    { id: 'lighting', name: 'Lighting', order: ['Lighting'] },
    { id: 'layers', name: 'Layers', order: ['Layer keys'] },
    { id: 'macros', name: 'Macros', order: ['Macros'] },
    {
        id: 'special',
        name: 'Special',
        order: ['Editing extras', 'Language', 'More keypad keys'],
    },
]

/** Basic's sub-sections that come in parts: each part → its sub-section. */
const WITHIN: ReadonlyMap<string, string> = new Map([
    ['Left', 'Modifiers'],
    ['Right', 'Modifiers'],
    ['Arrows', 'Navigation'],
    ['Home, End & paging', 'Navigation'],
    ['Mouse', 'Navigation'],
    ['F1–F12', 'F-keys'],
    ['F13–F24', 'F-keys'],
    ['Print Screen, Scroll Lock & Pause', 'F-keys'],
])

/** Sections that always come last in their group. */
const LAST_SECTIONS: ReadonlySet<string> = new Set(['Other keys'])

/** The media keys people actually bind, by catalog id (each firmware's
 *  codec encodes them its own way), in the order shown: they lead the Media
 *  tab instead of hiding among the hundred-odd rarer HID media controls. */
const PLAYBACK_ORDER: readonly string[] = [
    'media.transport.play_pause',
    'media.transport.prev',
    'media.transport.next',
    'media.transport.stop',
    'media.mute',
    'media.volume_decrement',
    'media.volume_increment',
    'consumer.display_brightness_decrement',
    'consumer.display_brightness_increment',
]

/** Catalog pages that aren't the keyboard page: where their keys go. */
const PAGE_PLACE: Readonly<Record<string, Place>> = {
    media: ['media', 'Media'],
    audio: ['media', 'Audio'],
    consumer: ['media', 'More media & system controls'],
    lighting: ['lighting', 'Lighting'],
    mouse: ['basic', 'Mouse'],
    macros: ['macros', 'Macros'],
    language: ['special', 'Language'],
    ac: ['special', 'App controls'],
    al: ['special', 'App launchers'],
    contact: ['special', 'Contacts'],
    'system-control': ['special', 'System'],
    wireless: ['special', 'Wireless'],
    'os-keys': ['special', 'OS keys'],
}

const KEYBOARD_PAGE = 0x07
const EDITING_AND_SPACE: ReadonlySet<number> = new Set([
    0x28, // Enter
    0x29, // Escape
    0x2a, // Backspace
    0x2b, // Tab
    0x2c, // Space
    0x39, // Caps Lock
    0x49, // Insert
    0x4c, // Delete
])

/** A keyboard-page (HID page 7) key, by usage id. */
function keyboardPlace(id: number): Place {
    if (id >= 0x04 && id <= 0x1d) return ['basic', 'Letters']
    if ((id >= 0x1e && id <= 0x27) || (id >= 0x2d && id <= 0x38) || id === 0x64)
        return ['basic', 'Numbers & symbols']
    if (EDITING_AND_SPACE.has(id)) return ['basic', 'Editing & space']
    if ((id >= 0x53 && id <= 0x63) || id === 0x67 || id === 0x85)
        return ['basic', 'Keypad']
    if (id >= 0xe0 && id <= 0xe3) return ['basic', 'Left']
    if (id >= 0xe4 && id <= 0xe7) return ['basic', 'Right']
    if (id >= 0x4f && id <= 0x52) return ['basic', 'Arrows']
    if (id === 0x4a || id === 0x4b || id === 0x4d || id === 0x4e)
        return ['basic', 'Home, End & paging']
    if (id >= 0x3a && id <= 0x45) return ['basic', 'F1–F12']
    if (id >= 0x68 && id <= 0x73) return ['basic', 'F13–F24']
    if (id >= 0x46 && id <= 0x48)
        return ['basic', 'Print Screen, Scroll Lock & Pause']
    if (id === 0x65 || (id >= 0x74 && id <= 0x7e))
        return ['special', 'Editing extras']
    if (id >= 0xb0 && id <= 0xdd) return ['special', 'More keypad keys']
    // The keyboard page's own Mute and Volume keys: in Media with the others,
    // but in a section of their own, since the consumer-page ones that lead the
    // tab look the same and are the ones operating systems honour.
    if (id >= 0x7f && id <= 0x81) return ['media', 'Keyboard mute & volume']
    return ['special', 'Other keys']
}

function placeOf(
    page: CatalogPage,
    entry: CatalogEntry,
    valueOf: (entry: CatalogEntry) => number | undefined,
): Place {
    if (/^(layer_lock|tri_layer)\./.test(entry.id))
        return ['layers', 'Layer keys']
    if (PLAYBACK_ORDER.includes(entry.id)) return ['media', 'Playback & volume']
    if (page.id === 'keyboard') {
        // Shifted symbols (! @ # …) are all number-row and punctuation keys.
        if (entry.id.startsWith('key.shifted.'))
            return ['basic', 'Numbers & symbols']
        // Placed by the key's HID usage, found from its catalog id: the
        // codec's value is the firmware's own code (a QMK keycode on QMK and
        // Vial, a HID usage only on ZMK).
        const usage = HID_USAGE_BY_CANONICAL.get(entry.id)
        const value = usage ? (usage.page << 16) | usage.usage : valueOf(entry)
        if (value === undefined) return ['special', 'Other keys']
        const [pageRaw, id] = hidUsagePageAndIdFromUsage(value)
        if ((pageRaw & 0xff) !== KEYBOARD_PAGE) return ['special', 'Other keys']
        return keyboardPlace(id)
    }
    return PAGE_PLACE[page.id] ?? ['special', page.name]
}

function sortByPlayback(entries: CatalogEntry[]): CatalogEntry[] {
    const rank = (e: CatalogEntry): number => PLAYBACK_ORDER.indexOf(e.id)
    return [...entries].sort((a, b) => rank(a) - rank(b))
}

/**
 * Regroup the catalog's pages into the key editor's tabs. Groups with no
 * keys are left out. Keyboard-page keys are placed by their HID usage, from
 * their catalog id; `valueOf` (the picker's codec lookup) stands in for keys
 * the catalog has no usage for.
 */
export function nkKeyGroups(
    pages: readonly CatalogPage[],
    valueOf: (entry: CatalogEntry) => number | undefined,
): KeyGroup[] {
    const buckets = new Map<KeyGroupId, Map<string, CatalogEntry[]>>()
    for (const page of pages) {
        for (const entry of page.entries) {
            const [group, title] = placeOf(page, entry, valueOf)
            let sections = buckets.get(group)
            if (!sections) {
                sections = new Map()
                buckets.set(group, sections)
            }
            const list = sections.get(title)
            if (list) list.push(entry)
            else sections.set(title, [entry])
        }
    }

    const groups: KeyGroup[] = []
    for (const { id, name, order } of GROUPS) {
        const sections = buckets.get(id)
        if (!sections) continue
        const rank = (title: string): number => {
            if (LAST_SECTIONS.has(title)) return order.length + 1
            const i = order.indexOf(title)
            return i === -1 ? order.length : i
        }
        const titles = [...sections.keys()].sort((a, b) => rank(a) - rank(b))
        groups.push({
            id,
            name,
            sections: titles.map((title) => {
                const entries = sections.get(title) ?? []
                const within = id === 'basic' ? WITHIN.get(title) : undefined
                return {
                    title,
                    ...(within && { within }),
                    entries:
                        title === 'Playback & volume'
                            ? sortByPlayback(entries)
                            : entries,
                }
            }),
        })
    }
    return groups
}
