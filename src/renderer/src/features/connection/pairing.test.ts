import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TransportFactory } from '@/transport/types'
import {
    loadLastPairKind,
    nextToTry,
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
