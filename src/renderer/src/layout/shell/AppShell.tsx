// Pattern check: no GoF pattern (-) — rejected — the editor's layout: a switch
// over the open section plus the effects every section needs; composition only.
//
// The NovelKeys editor, laid out like the NK T1 store: a black status bar, a
// white header with section tabs, and one page per section below. It replaces
// the classic sidebar + icon-toolbar shell (layout/Drawer, layout/Header),
// which stays in the tree unused to keep upstream Remappr merges simple.
import { useEffect, useMemo, useRef } from 'react'

import { useLayout } from '@/hooks/use-layouts'
import {
    useKeymapLoader,
    useSelectPhysicalLayout,
} from '@/features/keymap/useKeymapLoader'
import { useSaveModeSync } from '@/layout/toolbar/useSaveControls'
import { AutoLayoutResolver } from '@/features/firmware/AutoLayoutResolver'
import { DevicePreviewCapture } from '@/features/connection/DevicePreviewCapture'
import { ProfileRestoreManager } from '@/features/connection/ProfileRestoreManager'
import { CoachmarkTour } from '@/features/onboarding/CoachmarkTour'
import { KeymapPage } from '@/features/sections/keymap/KeymapPage'
import { LightingPage } from '@/features/sections/lighting/LightingPage'
import { MacrosPage } from '@/features/sections/macros/MacrosPage'
import { AdvancedKeysPage } from '@/features/sections/advanced/AdvancedKeysPage'
import { TestPage } from '@/features/sections/test/TestPage'
import { DevicePage } from '@/features/sections/device/DevicePage'
import useConnectionStore from '@/stores/connectionStore'
import useSectionStore, { type AppSection } from '@/stores/sectionStore'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { YiancarDesignsLogo } from '@/components/YiancarDesignsLogo'
import { LicenseNoticeModal } from '@/components/modals/LicenseNoticeModal'
import { AppHeader } from './AppHeader'
import { StatusBar } from './StatusBar'
import { useLeaveKeyboard } from './useLeaveKeyboard'
import { PhysicalLayoutContext } from './physicalLayout'
import { useAvailableSections } from './sections'

function SectionPage({ section }: { section: AppSection }): JSX.Element {
    switch (section) {
        case 'keymap':
            return <KeymapPage />
        case 'lighting':
            return <LightingPage />
        case 'macros':
            return <MacrosPage />
        case 'advanced':
            return <AdvancedKeysPage />
        case 'test':
            return <TestPage />
        case 'device':
            return <DevicePage />
    }
}

export function AppShell(): JSX.Element {
    const service = useConnectionStore((s) => s.service)
    const sections = useAvailableSections()
    const section = useSectionStore((s) => s.section)
    const setSection = useSectionStore((s) => s.setSection)
    // A section the keyboard lacks (say, Lighting after switching to a board
    // without RGB) falls back to the keymap.
    const active = sections.some((s) => s.id === section) ? section : 'keymap'
    const label = sections.find((s) => s.id === active)?.label ?? 'Keymap'

    // One useLayout() for the shell: the loader applies the chosen physical
    // layout, and the Device page picks it, through the same state.
    const layout = useLayout()
    useKeymapLoader(layout)
    const selectLayout = useSelectPhysicalLayout(layout)
    const layoutChoice = useMemo(
        () => ({
            layouts: layout.layouts,
            selected: layout.selectedPhysicalLayoutIndex,
            select: selectLayout,
        }),
        [layout.layouts, layout.selectedPhysicalLayoutIndex, selectLayout],
    )
    useSaveModeSync()
    // The logo and the status bar's Disconnect, back to the start page.
    const { leave, confirm } = useLeaveKeyboard()

    // A newly connected keyboard opens on its keymap.
    useEffect(() => {
        setSection('keymap')
    }, [service, setSection])

    // Each section opens at its top.
    const scrollRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0 })
    }, [active])

    return (
        <PhysicalLayoutContext.Provider value={layoutChoice}>
            <div className="app-shell flex h-full min-h-0 flex-col bg-background font-sans text-foreground">
                <StatusBar onLeave={leave} />
                <AppHeader
                    sections={sections}
                    active={active}
                    onSelect={setSection}
                    onHome={leave}
                />
                <AutoLayoutResolver />
                <DevicePreviewCapture />
                <ProfileRestoreManager />
                <div
                    ref={scrollRef}
                    className="app-ground flex min-h-0 flex-1 flex-col overflow-y-auto"
                >
                    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 pb-7 pt-5">
                        <h1 className="sr-only">{label}</h1>
                        <ErrorBoundary key={active}>
                            <SectionPage section={active} />
                        </ErrorBoundary>
                    </main>
                    {/* Keyboard screens only: the start page and the mouse
                        have no footer. */}
                    <footer className="mt-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-6 pb-7 text-[12.5px] text-muted-foreground">
                        <YiancarDesignsLogo />
                        <span
                            aria-hidden
                            className="hidden h-4 w-px bg-border sm:block"
                        />
                        <div>
                            <span>
                                &copy; {new Date().getFullYear()} — Remappr
                                Contributors
                            </span>
                            {' · '}
                            <LicenseNoticeModal />
                        </div>
                    </footer>
                </div>
                <CoachmarkTour />
                {confirm}
            </div>
        </PhysicalLayoutContext.Provider>
    )
}
