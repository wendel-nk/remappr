// Pattern check: no GoF pattern (-) — rejected — one pure pass over a tab's
// sections; data in, data out.
//
// A tab of the key editor as it is laid out: its sub-sections, each with its
// keys in one or more parts. Most have a single part with no name of its own
// (Letters); Modifiers, Navigation and F-keys keep theirs (Left and Right…).
// Parts, and whole sub-sections, with nothing left by the search are left out.
import { filterKeysBySearch } from '@/lib/keymap/keycodeGrid'
import type { PickerEntry, PickerGroup } from './pickerFaces'

export interface SubSection {
    title: string
    parts: { title?: string; entries: PickerEntry[] }[]
}

export function subSectionsOf(group: PickerGroup, query: string): SubSection[] {
    const subs: SubSection[] = []
    for (const { title, within, entries } of group.sections) {
        const found = filterKeysBySearch(entries, query)
        if (found.length === 0) continue
        if (!within) {
            subs.push({ title, parts: [{ entries: found }] })
            continue
        }
        const last = subs.at(-1)
        const part = { title, entries: found }
        if (last?.title === within) last.parts.push(part)
        else subs.push({ title: within, parts: [part] })
    }
    return subs
}
