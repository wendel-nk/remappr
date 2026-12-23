import { describe, expect, it } from 'vitest'
import type { CatalogEntry } from '@firmware/catalog/types'
import type { Keymap } from '@firmware/types'
import { resolveBindingLabels } from '@firmware/labels'
import { mockCodec } from '@firmware/clients/mock/codec'
import { boardKeySizes, keySizeOf } from './useKeySizes'

const entry = (id: string, w?: number, h?: number): CatalogEntry =>
    ({ id, label: id, name: id, kinds: ['hid'], w, h }) as CatalogEntry

// Widths in U, laid out the way every adapter reports them: hundredths of a U.
const keymap = (ids: (string | undefined)[], widths: number[]): Keymap =>
    ({
        availableLayers: 1,
        activeLayoutId: 0,
        layers: [
            {
                id: 0,
                name: 'Base',
                keys: ids.map((canonicalId) => ({
                    kind: 'kp',
                    params: [],
                    label: {},
                    canonicalId,
                })),
            },
        ],
        layouts: [
            {
                id: 0,
                name: 'Default',
                keys: widths.map((w, i) => ({
                    x: i * 100,
                    y: 0,
                    w: w * 100,
                    h: 100,
                })),
            },
        ],
    }) as unknown as Keymap

describe('picker key sizes', () => {
    it('takes a wide key’s size from the board', () => {
        const board = boardKeySizes(
            keymap(['key.bksp', 'key.space', 'key.a'], [2, 7, 1]),
        )
        expect(keySizeOf(entry('key.bksp', 225), board)).toEqual({ w: 2, h: 1 })
        expect(keySizeOf(entry('key.space', 625), board)).toEqual({
            w: 7,
            h: 1,
        })
    })

    it('falls back to the catalog size, then 1U', () => {
        const none = boardKeySizes(undefined)
        expect(keySizeOf(entry('key.space', 625), none)).toEqual({
            w: 6.25,
            h: 1,
        })
        expect(keySizeOf(entry('kp.plus', 100, 200), none)).toEqual({
            w: 1,
            h: 2,
        })
        expect(keySizeOf(entry('media.play'), none)).toEqual({ w: 1, h: 1 })
    })

    it('takes the biggest position when a key is bound twice', () => {
        const board = boardKeySizes(
            keymap(['key.enter', 'key.enter'], [1, 2.25]),
        )
        expect(keySizeOf(entry('key.enter', 225), board)).toEqual({
            w: 2.25,
            h: 1,
        })
    })

    it('keeps a 1U key at 1U even when it is bound to a wide position', () => {
        const board = boardKeySizes(keymap(['key.a'], [6.25]))
        expect(keySizeOf(entry('key.a', 100), board)).toEqual({ w: 1, h: 1 })
    })

    it('gives a key the same size the board draws it at', () => {
        const map = keymap(['key.bslh', 'key.enter'], [1.5, 2.25])
        const board = boardKeySizes(map)
        const drawn = resolveBindingLabels(map.layouts[0], map, 0)
        expect(board.get('key.bslh')).toEqual({
            w: drawn[0].width,
            h: drawn[0].height,
        })
        expect(board.get('key.enter')).toEqual({
            w: drawn[1].width,
            h: drawn[1].height,
        })
    })

    it('reads the key from its usage when the action does not name it', () => {
        const map = keymap([undefined], [2])
        const usage = mockCodec.encode('key.keyboard_backspace')!.value
        map.layers[0].keys[0].label.primaryUsage = usage
        expect(boardKeySizes(map).size).toBe(0)
        expect(
            boardKeySizes(map, mockCodec).get('key.keyboard_backspace'),
        ).toEqual({
            w: 2,
            h: 1,
        })
    })

    it('skips a position the keyboard reports without a size', () => {
        expect(boardKeySizes(keymap(['key.enter'], [0])).size).toBe(0)
    })
})
