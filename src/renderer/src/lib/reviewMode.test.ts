import { describe, expect, it } from 'vitest'
import { DEFAULT_NOVELOPS_ORIGIN, novelopsOrigin, reviewToken, startReviewMode } from './reviewMode'

const TOKEN = 'k57abcdefgh123.0123456789abcdef0123456789abcdef'

function fakeWindow(hash: string, stored: string | null = null, protocol = 'https:') {
    const added: Array<{ src: string; async: boolean; dataset: Record<string, string> }> = []
    const win = {
        location: { hash, protocol },
        sessionStorage: { getItem: (k: string) => (k === 'nkreview' ? stored : null) },
        document: {
            querySelector: (sel: string) => (sel === 'script[data-nkreview-loader]' && added.length ? added[0] : null),
            createElement: () => ({ src: '', async: false, dataset: {} as Record<string, string> }),
            head: { appendChild: (el: (typeof added)[number]) => added.push(el) },
        },
    }
    return { win, added }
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

describe('novelopsOrigin', () => {
    it('keeps a plain https origin and refuses anything else', () => {
        expect(novelopsOrigin(undefined)).toBe(DEFAULT_NOVELOPS_ORIGIN)
        expect(novelopsOrigin('https://ops.novelkeys.com')).toBe('https://ops.novelkeys.com')
        expect(novelopsOrigin('https://ops.novelkeys.com/')).toBe('https://ops.novelkeys.com')
        expect(novelopsOrigin('http://ops.novelkeys.com')).toBe(DEFAULT_NOVELOPS_ORIGIN)
        expect(novelopsOrigin('https://ops.novelkeys.com/path')).toBe(DEFAULT_NOVELOPS_ORIGIN)
        expect(novelopsOrigin('not a url')).toBe(DEFAULT_NOVELOPS_ORIGIN)
    })
})

describe('startReviewMode', () => {
    it('does nothing for a customer (no token)', () => {
        const { win, added } = fakeWindow('')
        expect(startReviewMode(win)).toBe(false)
        expect(added).toHaveLength(0)
    })
    it('loads the overlay from NovelOps once when the tab has a token', () => {
        const { win, added } = fakeWindow(`#nkreview=${TOKEN}`)
        expect(startReviewMode(win)).toBe(true)
        expect(startReviewMode(win)).toBe(false)
        expect(added).toHaveLength(1)
        expect(added[0].src).toBe(`${DEFAULT_NOVELOPS_ORIGIN}/review/overlay.js`)
        expect(added[0].async).toBe(true)
    })
    it('keeps going on later pages of the same tab', () => {
        const { win, added } = fakeWindow('', TOKEN)
        expect(startReviewMode(win, 'https://ops.novelkeys.com')).toBe(true)
        expect(added[0].src).toBe('https://ops.novelkeys.com/review/overlay.js')
    })
    it('never runs in the desktop app', () => {
        const { win, added } = fakeWindow(`#nkreview=${TOKEN}`, null, 'file:')
        expect(startReviewMode(win)).toBe(false)
        expect(added).toHaveLength(0)
    })
})
