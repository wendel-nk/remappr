import { describe, expect, it } from 'vitest'
import { CATALOG_PAGES } from '@firmware/catalog/pages'
import { mockCodec } from '@firmware/clients/mock/codec'
import { nkKeyGroups } from '@/lib/keymap/nkKeyGroups'
import { withPickerFaces } from './pickerFaces'
import { subSectionsOf } from './subSections'

const basic = withPickerFaces(
    nkKeyGroups(CATALOG_PAGES, (e) => mockCodec.encode(e.id)?.value),
)[0]

describe('sub-sections of a tab', () => {
    it('lists each once, with Modifiers, Navigation and F-keys in Basic', () => {
        expect(subSectionsOf(basic, '').map((s) => s.title)).toEqual([
            'Letters',
            'Numbers & symbols',
            'Editing & space',
            'Keypad',
            'Modifiers',
            'Navigation',
            'F-keys',
        ])
    })

    it('keeps the names of the parts, and none on a plain sub-section', () => {
        const subs = subSectionsOf(basic, '')
        const parts = (title: string): (string | undefined)[] | undefined =>
            subs.find((s) => s.title === title)?.parts.map((p) => p.title)
        expect(parts('Letters')).toEqual([undefined])
        expect(parts('Modifiers')).toEqual(['Left', 'Right'])
        expect(parts('F-keys')?.[0]).toBe('F1–F12')
    })

    it('loses no key', () => {
        const shown = subSectionsOf(basic, '').flatMap((s) =>
            s.parts.flatMap((p) => p.entries),
        )
        expect(shown).toEqual(basic.sections.flatMap((s) => s.entries))
    })

    it('leaves out what the search does not find', () => {
        const subs = subSectionsOf(basic, 'page up')
        expect(subs[0].title).toBe('Navigation')
        expect(subs[0].parts.map((p) => p.title)).toEqual([
            'Home, End & paging',
        ])
        expect(subs[0].parts[0].entries[0].face?.word).toBe('PG UP')
    })
})
