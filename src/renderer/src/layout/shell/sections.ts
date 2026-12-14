// Pattern check: no GoF pattern (-) — rejected — the editor's section list and
// which of them the connected keyboard supports; data plus one hook.
import { supportsRuntimeLighting } from '@firmware/config'
import useConfigStore from '@/stores/configStore'
import useConnectionStore from '@/stores/connectionStore'
import useLightingCatalogStore from '@/stores/lightingCatalogStore'
import type { AppSection } from '@/stores/sectionStore'

export interface SectionSpec {
    id: AppSection
    label: string
}

/** Every section, in tab order. */
export const SECTIONS: readonly SectionSpec[] = [
    { id: 'keymap', label: 'Keymap' },
    { id: 'lighting', label: 'Lighting' },
    { id: 'macros', label: 'Macros' },
    { id: 'advanced', label: 'Advanced keys' },
    { id: 'test', label: 'Test' },
    { id: 'device', label: 'Device' },
]

/** The sections the connected keyboard has something for. Keymap, Test and
 *  Device always show; the rest follow the firmware's capabilities, the same
 *  gates the classic toolbar used. */
export function useAvailableSections(): readonly SectionSpec[] {
    const service = useConnectionStore((s) => s.service)
    // A VIA definition applied after connect (online registry) can be what
    // gives the service its `rgb`; its effect list lands in this store in the
    // same step, so subscribing re-reads the service when that happens.
    useLightingCatalogStore((s) => s.catalog)
    const runtimeLighting = useConfigStore((s) => {
        const target = s.config?.meta.target
        return target ? supportsRuntimeLighting(target) : true
    })
    if (!service) return SECTIONS.filter((s) => s.id === 'keymap')

    const counts = service.dynamic?.getCounts()
    const has: Record<AppSection, boolean> = {
        keymap: true,
        lighting: !!service.rgb && runtimeLighting,
        macros: (service.macros?.getCount() ?? 0) > 0,
        advanced:
            !!counts?.tapDance ||
            !!counts?.combo ||
            !!counts?.keyOverride ||
            !!service.dynamic?.getAltRepeatKey ||
            !!service.limits,
        test: true,
        device: true,
    }
    return SECTIONS.filter((s) => has[s.id])
}
