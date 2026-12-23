/**
 * NovelOps review mode for the configurator.
 *
 * Mike and Wendel review the configurator from a NovelOps review room. The
 * room opens this site in a new tab with a review token in the fragment
 * (`#nkreview=<sessionId>.<nonce>`). Only then does this load NovelOps'
 * review overlay (`/review/overlay.js`), which draws the comment pins, live
 * cursors and the review sidebar, and talks to the room tab that opened it
 * with `postMessage`. NovelOps checks every message and does all writes;
 * the overlay never holds NovelOps credentials.
 *
 * Customers never load anything: without a token (in the fragment, or the
 * copy the overlay keeps in this tab's sessionStorage after the first page)
 * this does nothing. The script only ever comes from one of the NovelOps
 * addresses listed here, never from anything in the URL.
 */

/** The fragment key and sessionStorage key the overlay uses for the token. */
export const REVIEW_TOKEN_KEY = 'nkreview'

/** `<sessionId>.<nonce>`, the same shape the overlay accepts. */
const TOKEN = /^[A-Za-z0-9_-]{8,64}\.[A-Za-z0-9_-]{16,128}$/

/** The sessionStorage key for the NovelOps address this tab's room is open on (the theme's loader uses the same one). */
export const REVIEW_HOME_KEY = 'nkreview-home'

/**
 * The addresses NovelOps is served at, the current one first (it is the
 * default). The overlay only talks to the origin it was loaded from, so it
 * has to come from the address the review room is open on. When NovelOps
 * moves again, put the new address first. Take an address out before anyone
 * else could claim it.
 */
export const NOVELOPS_ORIGINS: readonly string[] = ['https://ops.novelkeys.com', 'https://novel-sort.vercel.app']

/** The addresses this build accepts: VITE_NOVELOPS_ORIGIN first when it is a plain https origin, then the list above. */
export function novelopsOrigins(override: string | undefined): readonly string[] {
    const extra = originOf(override)
    if (!override || !extra?.startsWith('https://') || extra !== override.replace(/\/$/, '')) return NOVELOPS_ORIGINS
    return [extra, ...NOVELOPS_ORIGINS.filter((o) => o !== extra)]
}

/**
 * The address to load the overlay from. The room opened this tab, so its
 * address is the page's referrer; after a reload or a later page it is the
 * copy kept in the tab. Anything not in `origins` is ignored.
 */
export function roomOrigin(referrer: string, stored: string | null, origins: readonly string[]): string {
    const from = originOf(referrer)
    if (from && origins.includes(from)) return from
    if (stored && origins.includes(stored)) return stored
    return origins[0]
}

function originOf(url: string | undefined): string | null {
    if (!url) return null
    try {
        return new URL(url).origin
    } catch {
        return null
    }
}

/** The review token in this tab: from the fragment, else the copy kept in sessionStorage. Null when there is none. */
export function reviewToken(hash: string, stored: string | null): string | null {
    const m = new RegExp(`(?:^#|&)${REVIEW_TOKEN_KEY}=([^&]+)`).exec(hash)
    let raw: string | null = null
    if (m) {
        try {
            raw = decodeURIComponent(m[1])
        } catch {
            raw = null
        }
    } else raw = stored
    return raw && TOKEN.test(raw) ? raw : null
}

interface ReviewWindow {
    location: { hash: string; protocol: string }
    sessionStorage?: { getItem(key: string): string | null; setItem(key: string, value: string): void }
    document: {
        referrer: string
        querySelector(selector: string): unknown
        createElement(tag: 'script'): { src: string; async: boolean; dataset: Record<string, string> }
        head: { appendChild(el: unknown): unknown }
    }
}

/**
 * Load the NovelOps review overlay when this tab was opened from a review
 * room. Returns true when it added the script. Call once, before the app
 * renders (the overlay reads the token from the fragment and keeps it for
 * later pages in this tab).
 */
export function startReviewMode(win: ReviewWindow, origins: readonly string[] = NOVELOPS_ORIGINS): boolean {
    // Only the web build (https, or http on a local dev server); the Electron app and file:// never review.
    if (win.location.protocol !== 'https:' && win.location.protocol !== 'http:') return false
    let stored: string | null = null
    let storedHome: string | null = null
    try {
        stored = win.sessionStorage?.getItem(REVIEW_TOKEN_KEY) ?? null
        storedHome = win.sessionStorage?.getItem(REVIEW_HOME_KEY) ?? null
    } catch {
        /* storage blocked: this page still works */
    }
    if (!reviewToken(win.location.hash, stored)) return false
    if (win.document.querySelector('script[data-nkreview-loader]')) return false
    const origin = roomOrigin(win.document.referrer, storedHome, origins)
    try {
        win.sessionStorage?.setItem(REVIEW_HOME_KEY, origin)
    } catch {
        /* storage blocked: this page still works */
    }
    const s = win.document.createElement('script')
    s.src = `${origin}/review/overlay.js`
    s.async = true
    s.dataset.nkreviewLoader = '1'
    win.document.head.appendChild(s)
    return true
}
