import { describe, expect, it } from 'vitest'
import { HID_USAGE_BY_CANONICAL } from '@firmware/catalog/entries'
import { CATALOG_PAGES } from '@firmware/catalog/pages'
import { mockCodec } from '@firmware/clients/mock/codec'
import { filterKeysBySearch } from '@/lib/keymap/keycodeGrid'
import { nkKeyGroups } from '@/lib/keymap/nkKeyGroups'
import {
    withPickerFaces,
    type PickerEntry,
    type PickerFace,
} from './pickerFaces'

const groups = withPickerFaces(
    nkKeyGroups(CATALOG_PAGES, (e) => mockCodec.encode(e.id)?.value),
)
const keysIn = (group: string, title: string): PickerEntry[] =>
    groups.find((g) => g.id === group)?.sections.find((s) => s.title === title)
        ?.entries ?? []
const usageOf = (e: PickerEntry): number | undefined =>
    HID_USAGE_BY_CANONICAL.get(e.id)?.usage

describe('picker faces', () => {
    it('names Esc, Del, App and the page keys instead of drawing an icon', () => {
        const word = (
            group: string,
            title: string,
            usage: number,
        ): PickerFace | undefined =>
            keysIn(group, title).find((e) => usageOf(e) === usage)?.face
        expect(word('basic', 'Editing & space', 0x29)).toEqual({ word: 'ESC' })
        expect(word('basic', 'Editing & space', 0x4c)).toEqual({ word: 'DEL' })
        expect(word('special', 'Editing extras', 0x65)).toEqual({ word: 'APP' })
        const paging = 'Home, End & paging'
        expect(word('navigation', paging, 0x4b)).toEqual({ word: 'PgUp' })
        expect(word('navigation', paging, 0x4e)).toEqual({ word: 'PgDn' })
    })

    it('shows the modifiers under their Windows and Mac names', () => {
        for (const [title, ctrl] of [
            ['Left', 0xe0],
            ['Right', 0xe4],
        ] as const) {
            const keys = keysIn('modifiers', title)
            expect(keys.map(usageOf)).toEqual([
                ctrl,
                ctrl + 1,
                ctrl + 2,
                ctrl + 2,
                ctrl + 3,
                ctrl + 3,
            ])
            expect(keys.map((e) => e.face?.word)).toEqual([
                undefined,
                undefined,
                undefined,
                'Option',
                'Win',
                'Command',
            ])
            // a twin is the same key: same id, so the same value and size
            expect(keys[3].id).toBe(keys[2].id)
            expect(keys[5].id).toBe(keys[4].id)
            expect(keys[5].name).toBe(`${title} Command`)
        }
    })

    it('finds them by either name', () => {
        const find = (query: string): string[] =>
            filterKeysBySearch(keysIn('modifiers', 'Left'), query).map(
                (e) => e.name,
            )
        expect(find('option')).toContain('Left Option')
        expect(find('command')).toContain('Left Command')
        expect(find('windows')).toContain('Left Win')
        expect(find('super')).toContain('Left Win')
    })

    it('leaves every other key as the catalog has it', () => {
        const all = groups.flatMap((g) => g.sections.flatMap((s) => s.entries))
        const catalog = CATALOG_PAGES.flatMap((p) => p.entries)
        expect(all).toHaveLength(catalog.length + 4)
        const unchanged = all.filter((e) => !e.face)
        for (const e of unchanged) expect(catalog).toContain(e)
    })
})
