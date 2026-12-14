/// <reference types="vite/client" />

declare const __APP_VERSION__: string

interface ImportMetaEnv {
    /** NovelOps' https origin, for review mode (lib/reviewMode.ts). Default https://novel-sort.vercel.app. */
    readonly VITE_NOVELOPS_ORIGIN?: string
}

declare namespace React {
    interface CSSProperties {
        WebkitAppRegion?: 'drag' | 'no-drag'
    }
}
