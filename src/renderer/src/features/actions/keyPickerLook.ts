// Pattern check: no GoF pattern (-) — rejected — one React context value read
// by the picker parts; no abstraction.
//
// How the key action picker lays itself out. 'classic' is Remappr's own
// picker; 'nk' is the NovelKeys key editor: the Action menu in the editor's
// header, the keys sorted into Basic / Modifiers / … tabs, and NK65 caps as
// the chips. The key editor provides 'nk'; everything else stays classic.
import { createContext, useContext } from 'react'

export type KeyPickerLook = 'classic' | 'nk'

export const KeyPickerLookContext = createContext<KeyPickerLook>('classic')

export const useKeyPickerLook = (): KeyPickerLook =>
    useContext(KeyPickerLookContext)
