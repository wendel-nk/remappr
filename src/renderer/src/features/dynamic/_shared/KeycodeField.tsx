// Pattern check: no GoF pattern (-) — rejected — presentational composition of an
// existing Popover + KeycodePickerGrid + HidUsageLabel behind a value/onChange
// field; the raw↔packed conversion lives in ./keycodes.
//
// A compact, by-name keycode field for the §24 dynamic editors (tap-dance slots,
// combos, key overrides, alt repeat, macro steps), replacing the raw hex/number
// inputs. Shows the current key and opens the shared KeycodePickerGrid to choose
// a new one. The grid reads the connected device's codec + catalog from the
// store, so no props are threaded here.
//
// In the NovelKeys look (KeyPickerLookContext 'nk') the key is drawn as an
// NK65v2 cap and the picker is the key editor's: groups, search and caps.
import { useMemo, useState } from 'react'

import {
    KeyPickerLookContext,
    useKeyPickerLook,
} from '@/features/actions/keyPickerLook'
import { HidUsageLabel } from '@/features/keymap/keyboard/HidUsageLabel'
import { KeycodePickerGrid } from '@/features/keymap/keycode-picker/KeycodePickerGrid'
import { Nk65Cap, Nk65EmptyCap } from '@/features/keymap/keycode-picker/Nk65Cap'
import { BUTTON_TEXT, FOCUS } from '@/features/sections/styles'
import { cn } from '@/lib/cn'
import useConnectionStore from '@/stores/connectionStore'
import { Button } from '@/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui/popover'

import { keycodeInfo, packedToRaw, rawToPacked } from './keycodes'

/** The NovelKeys cap size in the editors, px per key unit. */
const NK_U = 46

export function KeycodeField({
    value,
    onChange,
    disabled = false,
    label,
}: {
    value: number
    onChange: (raw: number) => void
    disabled?: boolean
    /** What the field is for ("Tap", "Trigger"), for screen readers. */
    label?: string
}): JSX.Element {
    const nk = useKeyPickerLook() === 'nk'
    const codec = useConnectionStore((s) => s.service?.codec)
    const [open, setOpen] = useState(false)
    const info = useMemo(() => keycodeInfo(value, codec), [value, codec])
    const pickerValue = info?.value ?? rawToPacked(value)

    if (nk) {
        const pick = (raw: number): void => {
            onChange(raw)
            setOpen(false)
        }
        return (
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        disabled={disabled}
                        aria-label={`${label ? `${label}: ` : ''}${
                            info ? info.name : 'no key'
                        }. Change`}
                        className={cn(
                            'inline-flex flex-none transition-transform enabled:hover:-translate-y-px disabled:opacity-50',
                            FOCUS,
                        )}
                        style={{ borderRadius: NK_U * 0.08 }}
                    >
                        {info ? (
                            <Nk65Cap
                                entryId={info.entry?.id}
                                value={info.value}
                                label={info.label}
                                icon={info.entry?.icon}
                                u={NK_U}
                            />
                        ) : (
                            <Nk65EmptyCap u={NK_U}>None</Nk65EmptyCap>
                        )}
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    className="flex w-[min(760px,calc(100vw-32px))] flex-col rounded-none p-0"
                    style={
                        { '--kc-picker-max-h': '320px' } as React.CSSProperties
                    }
                >
                    <KeyPickerLookContext.Provider value="nk">
                        <KeycodePickerGrid
                            value={pickerValue}
                            onValueChanged={(v) => pick(packedToRaw(v))}
                        />
                    </KeyPickerLookContext.Provider>
                    <div className="flex justify-end border-t border-border px-3 py-1">
                        <button
                            type="button"
                            onClick={(): void => pick(0)}
                            className={BUTTON_TEXT}
                        >
                            No key
                        </button>
                    </div>
                </PopoverContent>
            </Popover>
        )
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    className="h-8 min-w-16 px-2"
                    aria-label="Choose keycode"
                >
                    {value ? (
                        <HidUsageLabel hid_usage={rawToPacked(value)} />
                    ) : (
                        <span className="text-xs text-muted-foreground">
                            None
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-2" align="start">
                <KeycodePickerGrid
                    value={pickerValue}
                    onValueChanged={(v) => onChange(packedToRaw(v))}
                />
            </PopoverContent>
        </Popover>
    )
}
