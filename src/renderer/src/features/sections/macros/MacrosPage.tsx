// Pattern check: no GoF pattern (-) — rejected — page wrapper around the
// existing macros editor (MacrosTab).
//
// Macros: the classic Macros sheet as a page of its own, its keys drawn as
// NK65v2 caps with the key editor's picker.
import { KeyPickerLookContext } from '@/features/actions/keyPickerLook'
import { MacrosTab } from '@/features/dynamic/tabs/MacrosTab'
import useConnectionStore from '@/stores/connectionStore'
import { PAGE_LEDE, PAGE_TITLE, PANEL } from '../styles'

export function MacrosPage(): JSX.Element | null {
    const service = useConnectionStore((s) => s.service)
    if (!service) return null
    return (
        <>
            <div>
                <h2 className={PAGE_TITLE}>Macros</h2>
                <p className={PAGE_LEDE}>
                    A macro types a run of keys from a single key press. Build
                    one here, then put it on a key from the Keymap page.
                </p>
            </div>
            <section aria-label="Macros" className={`${PANEL} p-5`}>
                <KeyPickerLookContext.Provider value="nk">
                    <MacrosTab service={service} opened />
                </KeyPickerLookContext.Provider>
            </section>
        </>
    )
}
