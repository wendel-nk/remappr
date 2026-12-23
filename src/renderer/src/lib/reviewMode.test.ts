import { describe, expect, it } from 'vitest'
import { NOVELOPS_ORIGINS, novelopsOrigins, reviewToken, roomOrigin, startReviewMode } from './reviewMode'

const NEW = 'https://ops.novelkeys.com'
const OLD = 'https://novel-sort.vercel.app'
const TOKEN = 'k57abcdefgh123.0123456789abcdef0123456789abcdef'

function fakeWindow(hash: string, stored: string | null = null, protocol = 'https:', referrer = '', home: string | null = null) {
    const kept = new Map<string, string>()
    if (stored) kept.set('nkreview', stored)
    if (home) kept.set('nkreview-home', home)
    const added: Array<{ src: string; async: boolean; dataset: Record<string, string> }> = []
    const win = {
        location: { hash, protocol },
        sessionStorage: {
            getItem: (k: string) => kept.get(k) ?? null,
            setItem: (k: string, v: string) => void kept.set(k, v),
        },
        document: {
            referrer,
            querySelector: (sel: string) => (sel === 'script[data-nkreview-loader]' && added.length ? added[0] : null),
            createElement: () => ({ src: '', async: false, dataset: {} as Record<string, string> }),
            head: { appendChild: (el: (typeof added)[number]) => added.push(el) },
        },
    }
    return { win, added, kept }
}

describe('reviewToken', () => {
    it('reads the token from the fragment', () => {
        expect(reviewToken(`#nkreview=${TOKEN}`, null)).toBe(TOKEN)
        expect(reviewToken(`#a=1&nkreview=${TOKEN}`, null)).toBe(TOKEN)
    })
    it('falls back to the copy kept in sessionStorage', () => {
        expect(reviewToken('', TOKEN)).toBe(TOKEN)
    })
    it('ignores anything that is not a token', () => {
        expect(reviewToken('', null)).toBeNull()
        expect(reviewToken('#nkreview=short.x', null)).toBeNull()
        expect(reviewToken('#nkreview=%E0%A4%A', null)).toBeNull()
        expect(reviewToken('#xnkreview=' + TOKEN, null)).toBeNull()
    })
})

describe('novelopsOrigins', () => {
    it('is the two NovelOps addresses, the current one first', () => {
        expect(novelopsOrigins(undefined)).toEqual([NEW, OLD])
        expect(novelopsOrigins('')).toEqual([NEW, OLD])
    })
    it('puts a plain https override first and refuses anything else', () => {
        expect(novelopsOrigins('https://staging.example.com/')).toEqual(['https://staging.example.com', NEW, OLD])
        expect(novelopsOrigins(OLD)).toEqual([OLD, NEW])
        expect(novelopsOrigins('http://ops.novelkeys.com')).toEqual(NOVELOPS_ORIGINS)
        expect(novelopsOrigins('https://staging.example.com/path')).toEqual(NOVELOPS_ORIGINS)
        expect(novelopsOrigins('not a url')).toEqual(NOVELOPS_ORIGINS)
    })
})

describe('roomOrigin', () => {
    it('is the address the room is open on', () => {
        expect(roomOrigin(`${NEW}/`, null, NOVELOPS_ORIGINS)).toBe(NEW)
        expect(roomOrigin(`${OLD}/reviews/abc`, null, NOVELOPS_ORIGINS)).toBe(OLD)
    })
    it('follows the room that opened the tab over the kept copy', () => {
        expect(roomOrigin(`${NEW}/`, OLD, NOVELOPS_ORIGINS)).toBe(NEW)
    })
    it('uses the kept copy when the page came from somewhere else', () => {
        expect(roomOrigin('', OLD, NOVELOPS_ORIGINS)).toBe(OLD)
        expect(roomOrigin('https://configure.novelkeys.com/', OLD, NOVELOPS_ORIGINS)).toBe(OLD)
    })
    it('never uses an address that is not on the list', () => {
        expect(roomOrigin('https://evil.example/', 'https://evil.example', NOVELOPS_ORIGINS)).toBe(NEW)
        expect(roomOrigin('https://ops.novelkeys.com.evil.example/', null, NOVELOPS_ORIGINS)).toBe(NEW)
        expect(roomOrigin('http://novel-sort.vercel.app/', null, NOVELOPS_ORIGINS)).toBe(NEW)
        expect(roomOrigin('not a url', 'null', NOVELOPS_ORIGINS)).toBe(NEW)
    })
})

describe('startReviewMode', () => {
    it('does nothing for a customer (no token)', () => {
        const { win, added, kept } = fakeWindow('', null, 'https:', `${NEW}/`)
        expect(startReviewMode(win)).toBe(false)
        expect(added).toHaveLength(0)
        expect(kept.size).toBe(0)
    })
    it('loads the overlay from NovelOps once when the tab has a token', () => {
        const { win, added } = fakeWindow(`#nkreview=${TOKEN}`)
        expect(startReviewMode(win)).toBe(true)
        expect(startReviewMode(win)).toBe(false)
        expect(added).toHaveLength(1)
        expect(added[0].src).toBe(`${NEW}/review/overlay.js`)
        expect(added[0].async).toBe(true)
    })
    it.each([NEW, OLD])('loads the overlay from the address the room is open on (%s) and keeps it for the tab', (home) => {
        const { win, added, kept } = fakeWindow(`#nkreview=${TOKEN}`, null, 'https:', `${home}/`)
        expect(startReviewMode(win)).toBe(true)
        expect(added[0].src).toBe(`${home}/review/overlay.js`)
        expect(kept.get('nkreview-home')).toBe(home)
    })
    it('keeps going on later pages of the same tab, from the same address', () => {
        const { win, added } = fakeWindow('', TOKEN, 'https:', '', OLD)
        expect(startReviewMode(win)).toBe(true)
        expect(added[0].src).toBe(`${OLD}/review/overlay.js`)
    })
    it('still loads when the browser blocks storage', () => {
        const { win, added } = fakeWindow(`#nkreview=${TOKEN}`, null, 'https:', `${OLD}/`)
        const blocked = (): never => {
            throw new Error('blocked')
        }
        win.sessionStorage = { getItem: blocked, setItem: blocked }
        expect(startReviewMode(win)).toBe(true)
        expect(added[0].src).toBe(`${OLD}/review/overlay.js`)
    })
    it('never runs in the desktop app', () => {
        const { win, added } = fakeWindow(`#nkreview=${TOKEN}`, null, 'file:')
        expect(startReviewMode(win)).toBe(false)
        expect(added).toHaveLength(0)
    })
})
