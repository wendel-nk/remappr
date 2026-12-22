import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TransportFactory } from '@/transport/types'
import {
    loadLastPairKind,
    nextToTry,
    pairOffer,
    pairingOrder,
    saveLastPairKind,
} from './pairing'

const t = (
    communication: TransportFactory['communication'],
): TransportFactory =>
    ({ label: communication, communication }) as TransportFactory
const serial = t('serial')
const hid = t('hid')
const ble = t('ble')

afterEach(() => vi.unstubAllGlobals())

describe('pairing order', () => {
    it('tries raw HID first, whatever order they registered in', () => {
        expect(pairingOrder([serial, ble, hid], null)).toEqual([
            hid,
            serial,
            ble,
        ])
    })

    it('puts the kind that last worked first', () => {
        expect(pairingOrder([serial, hid], 'serial')).toEqual([serial, hid])
        expect(pairingOrder([serial, hid], 'ble')).toEqual([hid, serial])
    })

    it('offers the next kind, and goes back round', () => {
        const order = pairingOrder([serial, hid], null)
        expect(nextToTry(order, hid)).toBe(serial)
        expect(nextToTry(order, serial)).toBe(hid)
    })

    it('has nothing else to offer when there is one kind', () => {
        expect(nextToTry([hid], hid)).toBeNull()
    })
})

describe('what is offered after a try', () => {
    const order = [hid, serial]

    it('is only the likeliest kind before one', () => {
        expect(pairOffer(order, null)).toEqual({
            pair: hid,
            other: null,
        })
    })

    it('offers the other kind when the picker was closed', () => {
        expect(pairOffer(order, { tried: hid, outcome: 'cancelled' })).toEqual({
            pair: hid,
            other: serial,
        })
    })

    it('sticks to the same kind when the keyboard would not open', () => {
        expect(pairOffer(order, { tried: serial, outcome: 'failed' })).toEqual({
            pair: serial,
            other: null,
        })
    })

    it('has no other kind to offer when there is one', () => {
        expect(pairOffer([hid], { tried: hid, outcome: 'cancelled' })).toEqual({
            pair: hid,
            other: null,
        })
    })
})

describe('the last kind that worked', () => {
    it('is remembered, and a bad value is ignored', () => {
        const store = new Map<string, string>()
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => store.set(k, v),
        })
        expect(loadLastPairKind()).toBeNull()
        saveLastPairKind('serial')
        expect(loadLastPairKind()).toBe('serial')
        store.set('remappr.pair-kind', 'telepathy')
        expect(loadLastPairKind()).toBeNull()
    })

    it('survives blocked storage', () => {
        vi.stubGlobal('localStorage', {
            getItem: () => {
                throw new Error('blocked')
            },
            setItem: () => {
                throw new Error('blocked')
            },
        })
        expect(() => saveLastPairKind('hid')).not.toThrow()
        expect(loadLastPairKind()).toBeNull()
    })
})
