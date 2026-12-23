/// <reference types="vite/client" />

declare const __APP_VERSION__: string

interface ImportMetaEnv {
    /** An extra NovelOps https origin to accept and prefer in review mode (lib/reviewMode.ts). Not needed for the usual addresses. */
    readonly VITE_NOVELOPS_ORIGIN?: string
}

declare namespace React {
    interface CSSProperties {
        WebkitAppRegion?: 'drag' | 'no-drag'
    }
}
