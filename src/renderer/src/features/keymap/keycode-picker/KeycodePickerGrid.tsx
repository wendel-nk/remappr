// Pattern check: no GoF pattern (-) — rejected — picker rewrite to iterate catalog pages + use codec for canonical↔value translation; replaces legacy keyboards import flow.
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { Key } from 'react-aria-components'
import { Search } from 'lucide-react'
import { toast } from 'sonner'
import { hidUsagePageAndIdFromUsage } from '@/lib/actions/hidUsages'
import {
    filterKeysBySearch,
    groupEntriesIntoSections,
    maskMods,
} from '@/lib/keymap/keycodeGrid'
import { categoryForUsage } from '@/lib/keymap/keyCategory'
import { nkKeyGroups } from '@/lib/keymap/nkKeyGroups'
import { useKeyPickerLook } from '@/features/actions/keyPickerLook'
import { LABEL } from '@/features/sections/styles'
import { useKeycodeFilter } from '@/hooks/use-keycode-filter'
import useConnectionStore from '@/stores/connectionStore'
import useUserSettingsStore from '@/stores/userSettingsStore'
import type { CatalogEntry, KeyCatalog } from '@firmware/catalog/types'
import type { KeycodeCodec } from '@firmware/codec'
import KeycodeButton from './KeycodeButton.tsx'
import { Nk65KeyChip } from './Nk65KeyChip'
import { emitFromState, idToModBit, isModifierKey } from './keycodePickerUtils'
import { withPickerFaces, type PickerEntry } from './pickerFaces'
import { subSectionsOf } from './subSections'
import { keySizeOf, useKeySizes } from './useKeySizes'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/tabs'
import { Input } from '@/ui/input'

// pattern-check: skip additive optional codec-injection prop on existing data interface
interface KeycodePickerGridProps {
    value?: number
    label?: string
    highlightedKeys?: number[]
    onValueChanged?: (value?: number) => void
    // Fired when the user clicks a tile carrying entry.behaviorRef
    // (ZMK runtime &macro_* / &combo_* tiles, Remappr §24 named macros).
    // The picker bypasses the slot/value flow and emits the behavior id
    // directly so the caller can switch the bound action type wholesale.
    // `params` carries the composite pool index for Remappr macros; ZMK
    // behaviors omit it (the caller fills slot defaults).
    onActionChosen?: (kind: string, params?: number[]) => void
    // Optional codec override. The editor leaves this unset and the grid
    // reads the connected device's codec from the store; the deviceless
    // Keyboard Builder injects a codec (the HID-usage mockCodec) so the
    // same grid works with no connection.
    codec?: KeycodeCodec
    // Optional catalog override (firmware-filtered pages). The builder passes
    // this so the grid shows only keys valid for the selected firmware; the
    // editor omits it and the hook reads the connected device's catalog.
    catalog?: KeyCatalog
}

const CONTAINER_MAX_HEIGHT = 350

// pattern-check: skip mechanical move of pure mod-bit helpers to sibling utils
export function KeycodePickerGrid({
    value,
    onValueChanged,
    onActionChosen,
    highlightedKeys,
    codec: codecOverride,
    catalog,
}: KeycodePickerGridProps): JSX.Element {
    const {
        searchQuery,
        setSearchQuery,
        activeTab,
        setActiveTab,
        pages,
        pagesWithMatches,
    } = useKeycodeFilter(catalog)

    const storeCodec = useConnectionStore((s) => s.service?.codec)
    const codec = codecOverride ?? storeCodec
    const colorMode = useUserSettingsStore((s) => s.colorMode)

    const [modFlags, setModFlags] = useState<number>(0)
    const [baseKey, setBaseKey] = useState<number | undefined>(undefined)

    // Build a lookup keyed by encoded numeric value so we can resolve the
    // active page tab from incoming `value` and reuse during render. Falls
    // back to (page<<16)|usage encoding when codec absent (pre-connect).
    const valueByEntryId = useMemo(() => {
        const map = new Map<string, number>()
        if (!codec) return map
        for (const page of pages) {
            for (const entry of page.entries) {
                const enc = codec.encode(entry.id)
                if (enc) map.set(entry.id, enc.value)
            }
        }
        return map
    }, [codec, pages])

    const valueToEntry = useMemo(() => {
        const map = new Map<number, CatalogEntry>()
        for (const page of pages) {
            for (const entry of page.entries) {
                const v = valueByEntryId.get(entry.id)
                if (v !== undefined) map.set(v, entry)
            }
        }
        return map
    }, [pages, valueByEntryId])

    // O(1) page resolution for the active-tab sync below (was a nested
    // findIndex/some scan over every entry per selection change).
    const pageIndexByEntryId = useMemo(() => {
        const map = new Map<string, number>()
        pages.forEach((page, idx) => {
            for (const entry of page.entries) {
                if (!map.has(entry.id)) map.set(entry.id, idx)
            }
        })
        return map
    }, [pages])

    // Masked highlight values as a Set — isKeySelected runs per rendered tile,
    // so a linear highlightedKeys scan there is O(entries × highlights).
    const highlightedValues = useMemo(
        () => new Set((highlightedKeys ?? []).map((k) => maskMods(k))),
        [highlightedKeys],
    )

    // The NovelKeys key editor regroups the catalog's pages into its own tabs
    // (Basic, Media, Special…), with the same search and tab-follows-
    // value behaviour as the page tabs below.
    const nk = useKeyPickerLook() === 'nk'
    // The NK editor draws each key at its size on the keyboard, in the
    // board's own units.
    const { onBoard: boardKeySizes, u: pickerU } = useKeySizes()
    const searchId = useId()
    const groups = useMemo(
        () =>
            nk
                ? withPickerFaces(
                      nkKeyGroups(pages, (e) => valueByEntryId.get(e.id)),
                  )
                : [],
        [nk, pages, valueByEntryId],
    )
    const groupIdByEntryId = useMemo(() => {
        const map = new Map<string, string>()
        for (const g of groups)
            for (const section of g.sections)
                for (const entry of section.entries)
                    if (!map.has(entry.id)) map.set(entry.id, g.id)
        return map
    }, [groups])
    const [userGroup, setUserGroup] = useState('basic')
    const groupHasMatches = useMemo(
        () =>
            new Map<string, boolean>(
                groups.map((g) => [
                    g.id,
                    g.sections.some(
                        (section) =>
                            filterKeysBySearch(section.entries, searchQuery)
                                .length > 0,
                    ),
                ]),
            ),
        [groups, searchQuery],
    )
    const activeGroup = useMemo(() => {
        const current = groupHasMatches.has(userGroup)
            ? userGroup
            : (groups[0]?.id ?? '')
        if (!searchQuery.trim() || groupHasMatches.get(current)) return current
        return groups.find((g) => groupHasMatches.get(g.id))?.id ?? current
    }, [userGroup, groups, groupHasMatches, searchQuery])

    const handleKeySelect = useCallback(
        (e: Key | null) => {
            if (typeof e !== 'number') {
                setBaseKey(undefined)
                setModFlags(0)
                onValueChanged?.(undefined)
                return
            }
            const [page, id] = hidUsagePageAndIdFromUsage(e)
            if (isModifierKey(page, id)) {
                const nextFlags = modFlags ^ idToModBit(id)
                setModFlags(nextFlags)
                onValueChanged?.(emitFromState(baseKey, nextFlags))
                return
            }
            setBaseKey(e)
            onValueChanged?.(emitFromState(e, modFlags))
        },
        [baseKey, modFlags, onValueChanged],
    )

    useEffect(() => {
        /* eslint-disable react-hooks/set-state-in-effect */
        if (value === undefined || value === 0) {
            setBaseKey(undefined)
            setModFlags(0)
            return
        }
        const flags = (value >> 24) & 0xff
        const base = maskMods(value)
        const [page, id] = hidUsagePageAndIdFromUsage(base)
        if (flags === 0 && isModifierKey(page, id)) {
            setModFlags(idToModBit(id))
            setBaseKey(undefined)
        } else {
            setModFlags(flags)
            setBaseKey(base)
        }
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [value])

    useEffect(() => {
        if (value === undefined || value === 0) return
        const masked = maskMods(value)
        const entry = valueToEntry.get(masked)
        if (entry) {
            const idx = pageIndexByEntryId.get(entry.id)
            if (idx !== undefined) setActiveTab(idx.toString())
            const group = groupIdByEntryId.get(entry.id)
            /* eslint-disable-next-line react-hooks/set-state-in-effect -- the tab follows the bound key, as the page tab above does */
            if (group) setUserGroup(group)
        }
    }, [
        value,
        pageIndexByEntryId,
        valueToEntry,
        setActiveTab,
        groupIdByEntryId,
    ])

    function isKeySelected(entryValue: number | undefined): boolean {
        if (entryValue === undefined) return false
        const [page, id] = hidUsagePageAndIdFromUsage(entryValue)
        if (isModifierKey(page, id)) {
            return (modFlags & idToModBit(id)) !== 0
        }
        if (baseKey !== undefined && baseKey === entryValue) return true
        if (highlightedValues.has(entryValue)) return true
        return false
    }

    const renderChip = (entry: PickerEntry, keyIndex: number): JSX.Element => {
        const entryValue = valueByEntryId.get(entry.id)
        const behaviorKind = entry.behaviorRef?.kind
        const displayOnlyClick = entry.displayOnly
            ? (): void => {
                  toast.info(
                      entry.displayOnlyNote ??
                          `${entry.label} is a sideloaded combo definition — assign it via the .keymap file, not the picker.`,
                  )
              }
            : undefined
        const overrideClick =
            displayOnlyClick ??
            (behaviorKind
                ? () =>
                      onActionChosen?.(behaviorKind, entry.behaviorRef?.params)
                : undefined)
        if (nk) {
            const size = keySizeOf(entry, boardKeySizes)
            return (
                <Nk65KeyChip
                    key={`${entry.id}-${keyIndex}`}
                    entryId={entry.id}
                    value={entryValue ?? 0}
                    label={entry.label}
                    name={entry.name}
                    icon={entry.icon}
                    face={entry.face}
                    aliases={entry.aliases}
                    notes={entry.notes}
                    onSelect={handleKeySelect}
                    onClickOverride={overrideClick}
                    isSelected={
                        behaviorKind || entry.displayOnly
                            ? false
                            : isKeySelected(entryValue)
                    }
                    u={pickerU}
                    w={size.w}
                    h={size.h}
                />
            )
        }
        return (
            <KeycodeButton
                key={`${entry.id}-${keyIndex}`}
                value={entryValue ?? 0}
                label={entry.label}
                name={entry.name}
                icon={entry.icon}
                aliases={entry.aliases}
                notes={entry.notes}
                colorMode={colorMode}
                baseKeyValue={entryValue ?? 0}
                onSelect={handleKeySelect}
                onClickOverride={overrideClick}
                isSelected={
                    behaviorKind || entry.displayOnly
                        ? false
                        : isKeySelected(entryValue)
                }
            />
        )
    }

    if (nk)
        return (
            <Tabs
                value={activeGroup}
                onValueChange={setUserGroup}
                className="w-full min-w-0"
            >
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-5 py-3">
                    <TabsList
                        aria-label="Key groups"
                        className="h-auto flex-wrap justify-start gap-1 rounded-none bg-transparent p-0"
                    >
                        {groups.map((g) => (
                            <TabsTrigger
                                key={g.id}
                                value={g.id}
                                disabled={
                                    searchQuery.trim() !== '' &&
                                    !groupHasMatches.get(g.id)
                                }
                                className="h-10 rounded-none px-3 text-[13px] font-bold uppercase text-muted-foreground hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_-3px_0_var(--nk-flag)]"
                            >
                                {g.name}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <div className="relative flex min-w-[220px] flex-[0_1_300px] items-center">
                        <label htmlFor={searchId} className="sr-only">
                            Search keys
                        </label>
                        <Search
                            aria-hidden
                            className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                        />
                        <Input
                            id={searchId}
                            type="search"
                            placeholder="Search keys"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-10 rounded-none pl-9 text-[14px]"
                        />
                    </div>
                </div>
                {groups.map((g) => (
                    <TabsContent
                        key={g.id}
                        value={g.id}
                        className="mt-0 flex flex-col gap-4 px-5 pb-5 pt-4"
                        style={{
                            maxHeight: `var(--kc-picker-max-h, ${CONTAINER_MAX_HEIGHT}px)`,
                            overflowY: 'auto',
                        }}
                    >
                        {subSectionsOf(g, searchQuery).map((sub) => (
                            <div key={sub.title}>
                                <div className={`${LABEL} mb-2`}>
                                    {sub.title}
                                </div>
                                {/* A sub-section in parts (Modifiers: Left
                                    and Right) shows them side by side where
                                    they fit. */}
                                <div className="flex flex-wrap gap-x-8 gap-y-3">
                                    {sub.parts.map((part) => (
                                        <div key={part.title ?? sub.title}>
                                            {part.title && (
                                                <div className="mb-1.5 text-[12px] leading-4 text-muted-foreground">
                                                    {part.title}
                                                </div>
                                            )}
                                            <div className="flex flex-wrap items-start gap-1.5">
                                                {part.entries.map(renderChip)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </TabsContent>
                ))}
            </Tabs>
        )

    return (
        <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="@container w-full min-w-0"
        >
            {/* Container-query layout: tabs + search sit on one row in a wide
                surface (bottom sheet) and stack vertically in the narrow inspector
                panel — never forcing a horizontal scrollbar. */}
            <div className="mb-4 flex flex-col gap-2 @lg:flex-row @lg:items-center">
                <TabsList className="flex h-auto min-w-0 flex-wrap @lg:flex-1">
                    {pages.map((page, index) => {
                        const match = pagesWithMatches[index]
                        const isDisabled =
                            searchQuery.trim() !== '' && !match?.hasMatches
                        return (
                            <TabsTrigger
                                key={page.id}
                                value={index.toString()}
                                disabled={isDisabled}
                            >
                                {page.name}
                            </TabsTrigger>
                        )
                    })}
                </TabsList>
                <Input
                    type="text"
                    placeholder="Search keycodes by label..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full @lg:w-56 @lg:flex-none"
                />
            </div>

            {/* pattern-check: skip — presentational render swap (positioned grid → grouped chip sections); grouping logic is in the pure keycodeGrid helper */}
            {pages.map((page, index) => {
                const filteredKeys = filterKeysBySearch(
                    page.entries,
                    searchQuery,
                )

                // Keyboard-grid pages get the design's named category sections;
                // flat-grid pages stay a single ungrouped wrap.
                const sections =
                    page.style === 'keyboard-grid'
                        ? groupEntriesIntoSections(filteredKeys, (entry) =>
                              categoryForUsage(valueByEntryId.get(entry.id)),
                          )
                        : [{ title: '', entries: filteredKeys }]

                return (
                    <TabsContent
                        key={page.id}
                        value={index.toString()}
                        className="mt-4"
                    >
                        {
                            // pattern-check: skip — presentational grouped chip-section render; logic in keycodeGrid helper
                        }
                        <div
                            className="px-2 py-1"
                            style={{
                                // Tall surfaces (inspector panel) set --kc-picker-max-h
                                // so the chip list fills the column; the bottom sheet
                                // falls back to the fixed cap.
                                maxHeight: `var(--kc-picker-max-h, ${CONTAINER_MAX_HEIGHT}px)`,
                                overflowY: 'auto',
                                overflowX: 'hidden',
                            }}
                        >
                            <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                <span className="rounded-full bg-secondary px-2 py-0.5 tabular-nums text-foreground">
                                    {filteredKeys.length}
                                </span>
                                {filteredKeys.length === 1 ? 'key' : 'keys'}
                                {searchQuery.trim()
                                    ? ' matched'
                                    : ' in this tab'}
                            </div>
                            {sections.map((section) => (
                                <div
                                    key={section.title || 'all'}
                                    className="mb-4"
                                >
                                    {section.title && (
                                        <div className="mb-2 flex items-baseline gap-2">
                                            <span className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                                                {section.title}
                                            </span>
                                            <span className="text-[10px] tabular-nums text-muted-foreground/60">
                                                {section.entries.length}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex flex-wrap gap-1.5">
                                        {section.entries.map(
                                            (entry, keyIndex) =>
                                                renderChip(entry, keyIndex),
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                )
            })}
        </Tabs>
    )
}
