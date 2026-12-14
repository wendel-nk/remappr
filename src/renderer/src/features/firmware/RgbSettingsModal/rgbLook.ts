// Pattern check: no GoF pattern (-) — rejected — one React context value read
// by the lighting controls; no abstraction.
//
// How the lighting controls draw themselves. 'classic' is Remappr's sheet;
// 'nk' is the NovelKeys Lighting page's panel (effect list with previews,
// colour squares, labelled sliders). The panel provides 'nk'.
import { createContext, useContext } from 'react'

export type RgbLook = 'classic' | 'nk'

export const RgbLookContext = createContext<RgbLook>('classic')

export const useRgbLook = (): RgbLook => useContext(RgbLookContext)
