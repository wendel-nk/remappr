// pattern-check: skip — assertions over the pure key-group regrouping
import { describe, expect, it } from 'vitest'
import { CATALOG_PAGES } from '@firmware/catalog/pages'
import type { CatalogEntry, CatalogPage } from '@firmware/catalog/types'
import { mockCodec } from '@firmware/clients/mock/codec'
import { qmkCodec } from '@firmware/clients/qmk/codec'
import { vialCodec } from '@firmware/clients/qmk-vial/codec'
import { hidUsageFromPageAndId } from '@/lib/actions/hidUsages'
import { nkKeyGroups } from './nkKeyGroups'

const valueOf = (e: CatalogEntry): number | undefined =>
    mockCodec.encode(e.id)?.value

const entry = (id: string, label = id): CatalogEntry => ({
    id,
    label,
    name: label,
    kinds: ['hid'],
})

describe('nkKeyGroups', () => {
    it('places every catalog key exactly once', () => {
        const groups = nkKeyGroups(CATALOG_PAGES, valueOf)
        const placed = groups.flatMap((g) =>
            g.sections.flatMap((s) => s.entries),
        )
        const all = CATALOG_PAGES.flatMap((p) => p.entries)
        expect(placed).toHaveLength(all.length)
        expect(new Set(placed)).toEqual(new Set(all))
    })

    it('orders the tabs the way the editor shows them', () => {
        const ids = nkKeyGroups(CATALOG_PAGES, valueOf).map((g) => g.id)
        const order = [
            'basic',
            'media',
            'lighting',
            'layers',
            'macros',
            'special',
        ]
        expect(ids).toEqual(order.filter((id) => ids.includes(id as never)))
        expect(ids.slice(0, 2)).toEqual(['basic', 'media'])
    })

    it('sorts keyboard keys by what they do', () => {
        const usage = (id: number): number => hidUsageFromPageAndId(0x07, id)
        const keys: [string, number][] = [
            ['q', 0x14],
            ['1', 0x1e],
            ['esc', 0x29],
            ['caps', 0x39],
            ['lshift', 0xe1],
            ['rctrl', 0xe4],
            ['kpxor', 0xc2],
            ['kbmute', 0x7f],
            ['up', 0x52],
            ['home', 0x4a],
            ['f5', 0x3e],
            ['f13', 0x68],
            ['prtsc', 0x46],
            ['kp1', 0x59],
            ['menu', 0x65],
            ['lang1', 0x90],
        ]
        const values = new Map(keys)
        const page: CatalogPage = {
            id: 'keyboard',
            name: 'Keyboard',
            style: 'keyboard-grid',
            visible: true,
            entries: keys.map(([id]) => entry(id)),
        }
        const groups = nkKeyGroups([page], (e) => {
            const id = values.get(e.id)
            return id === undefined ? undefined : usage(id)
        })
        const where = (id: string): string => {
            for (const g of groups)
                for (const s of g.sections)
                    if (s.entries.some((e) => e.id === id))
                        return `${g.id}/${s.title}`
            return 'missing'
        }
        expect(where('q')).toBe('basic/Letters')
        expect(where('1')).toBe('basic/Numbers & symbols')
        expect(where('esc')).toBe('basic/Editing & space')
        expect(where('caps')).toBe('basic/Editing & space')
        expect(where('kp1')).toBe('basic/Keypad')
        expect(where('lshift')).toBe('basic/Left')
        expect(where('rctrl')).toBe('basic/Right')
        expect(where('up')).toBe('basic/Arrows')
        expect(where('home')).toBe('basic/Home, End & paging')
        expect(where('f5')).toBe('basic/F1–F12')
        expect(where('f13')).toBe('basic/F13–F24')
        expect(where('prtsc')).toBe('basic/Print Screen, Scroll Lock & Pause')
        expect(where('menu')).toBe('special/Editing extras')
        expect(where('lang1')).toBe('special/Other keys')
        expect(where('kpxor')).toBe('special/More keypad keys')
        expect(where('kbmute')).toBe('media/Keyboard mute & volume')
        const special = groups.find((g) => g.id === 'special')
        expect(special?.sections.at(-1)?.title).toBe('Other keys')
        expect(groups[0].sections.map((s) => s.title)).toEqual([
            'Letters',
            'Numbers & symbols',
            'Editing & space',
            'Keypad',
            'Left',
            'Right',
            'Arrows',
            'Home, End & paging',
            'F1–F12',
            'F13–F24',
            'Print Screen, Scroll Lock & Pause',
        ])
    })

    it('has Modifiers, Navigation and F-keys as sub-sections of Basic', () => {
        const basic = nkKeyGroups(CATALOG_PAGES, valueOf)[0]
        const parts = (sub: string): string[] =>
            basic.sections.filter((s) => s.within === sub).map((s) => s.title)
        expect(parts('Modifiers')).toEqual(['Left', 'Right'])
        expect(parts('Navigation').slice(0, 2)).toEqual([
            'Arrows',
            'Home, End & paging',
        ])
        expect(parts('F-keys')).toEqual([
            'F1–F12',
            'F13–F24',
            'Print Screen, Scroll Lock & Pause',
        ])
        // the parts of one sub-section sit next to each other
        const order = basic.sections.map((s) => s.within ?? s.title)
        const runs = order.filter((name, i) => name !== order[i - 1])
        expect(new Set(runs).size).toBe(runs.length)
    })

    it('puts other pages under their group, or Special by page name', () => {
        const page = (id: string, name: string): CatalogPage => ({
            id,
            name,
            style: 'flat-grid',
            visible: true,
            entries: [entry(`${id}.one`)],
        })
        const groups = nkKeyGroups(
            [
                page('lighting', 'Lighting'),
                page('macros', 'Macros'),
                page('midi', 'MIDI'),
                page('mouse', 'Mouse'),
            ],
            () => undefined,
        )
        expect(
            groups.map((g) => [g.id, g.sections.map((s) => s.title)]),
        ).toEqual([
            ['basic', ['Mouse']],
            ['lighting', ['Lighting']],
            ['macros', ['Macros']],
            ['special', ['MIDI']],
        ])
    })

    it('leads Media with playback and volume, in order', () => {
        const media = nkKeyGroups(CATALOG_PAGES, valueOf).find(
            (g) => g.id === 'media',
        )
        expect(media?.sections[0].title).toBe('Playback & volume')
        expect(media?.sections[0].entries.map((e) => e.id)).toEqual([
            'media.transport.play_pause',
            'media.transport.prev',
            'media.transport.next',
            'media.transport.stop',
            'media.mute',
            'media.volume_decrement',
            'media.volume_increment',
            'consumer.display_brightness_decrement',
            'consumer.display_brightness_increment',
        ])
    })

    it('groups keys the same on QMK and Vial as on the demo', () => {
        type Codec = typeof mockCodec
        const placesBy = (codec: Codec): Map<string, string> => {
            const places = new Map<string, string>()
            const groups = nkKeyGroups(
                CATALOG_PAGES,
                (e) => codec.encode(e.id)?.value,
            )
            for (const g of groups)
                for (const sec of g.sections)
                    for (const e of sec.entries)
                        places.set(e.id, `${g.id}/${sec.title}`)
            return places
        }
        const demo = placesBy(mockCodec)
        for (const codec of [qmkCodec, vialCodec]) {
            const places = placesBy(codec)
            // QMK keycodes aren't HID usages: A is 0x04, not 0x070004
            const a = codec.decode(0x04)?.canonicalId ?? ''
            expect(places.get(a)).toBe('basic/Letters')
            expect(places.get('key.shifted.exclaim')).toBe(
                'basic/Numbers & symbols',
            )
            for (const page of CATALOG_PAGES)
                for (const e of page.entries) {
                    if (!codec.supports(e.id) || !mockCodec.supports(e.id))
                        continue
                    expect(`${e.id} ${places.get(e.id)}`).toBe(
                        `${e.id} ${demo.get(e.id)}`,
                    )
                }
        }
    })

    it('leaves out groups with no keys', () => {
        expect(nkKeyGroups([], valueOf)).toEqual([])
    })
})
