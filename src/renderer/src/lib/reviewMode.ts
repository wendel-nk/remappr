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
 * this does nothing. The script comes from one fixed NovelOps origin, never
 * from anything in the URL.
 */

/** The fragment key and sessionStorage key the overlay uses for the token. */
export const REVIEW_TOKEN_KEY = 'nkreview'

/** `<sessionId>.<nonce>`, the same shape the overlay accepts. */
const TOKEN = /^[A-Za-z0-9_-]{8,64}\.[A-Za-z0-9_-]{16,128}$/

/**
 * Where NovelOps is served. The overlay only talks to the origin it was
 * loaded from, so this must be the NovelOps address the review room runs
 * on. When NovelOps moves (a novelkeys.com subdomain is planned), set
 * VITE_NOVELOPS_ORIGIN (an https origin) in the Pages build
 * (.github/workflows/main.yml, build step env) or change this default.
 */
export const DEFAULT_NOVELOPS_ORIGIN = 'https://novel-sort.vercel.app'

/** The NovelOps origin to load the overlay from: the build's override if it is a plain https origin, else the default. */
export function novelopsOrigin(override: string | undefined): string {
    if (!override) return DEFAULT_NOVELOPS_ORIGIN
    try {
        const url = new URL(override)
        if (url.protocol === 'https:' && url.origin === override.replace(/\/$/, '')) return url.origin
    } catch {
        /* not a URL: keep the default */
    }
    return DEFAULT_NOVELOPS_ORIGIN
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
    sessionStorage?: { getItem(key: string): string | null }
    document: {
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
export function startReviewMode(win: ReviewWindow, origin: string = DEFAULT_NOVELOPS_ORIGIN): boolean {
    // Only the web build (https, or http on a local dev server); the Electron app and file:// never review.
    if (win.location.protocol !== 'https:' && win.location.protocol !== 'http:') return false
    let stored: string | null = null
    try {
        stored = win.sessionStorage?.getItem(REVIEW_TOKEN_KEY) ?? null
    } catch {
        stored = null
    }
    if (!reviewToken(win.location.hash, stored)) return false
    if (win.document.querySelector('script[data-nkreview-loader]')) return false
    const s = win.document.createElement('script')
    s.src = `${origin}/review/overlay.js`
    s.async = true
    s.dataset.nkreviewLoader = '1'
    win.document.head.appendChild(s)
    return true
}
