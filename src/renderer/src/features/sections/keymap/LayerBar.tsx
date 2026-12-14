// Pattern check: no GoF pattern (-) — rejected — presentational row over the
// existing layer hooks (useLayerActions, useLayerDragReorder); no abstraction.
//
// The keymap page's layers, as a row of buttons above the board: a colour
// square and the name, the open layer drawn black. The open layer carries a
// menu (rename, duplicate, delete); a dashed button adds a layer. As in the
// classic sidebar, hovering a layer peeks it on the board and layers drag to
// reorder.
import { useId, useState } from 'react'
import { ChevronDown, Copy, Pencil, Plus, Trash } from 'lucide-react'

import { useFeatureAvailable } from '@/features/firmware/useFeatureAvailable'
import { useKeymapDraftSetter } from '@/features/keymap/useKeymapLoader'
import { useClampedLayerSelection } from '@/hooks/use-clamped-layer-selection'
import { useLayerActions } from '@/hooks/use-layer-actions'
import { useLayerDragReorder } from '@/hooks/use-layer-drag-reorder'
import { cn } from '@/lib/cn'
import { layerAccent } from '@/lib/keymap/keyCategory'
import useKeymapStore from '@/stores/keymapStore'
import useLayerPeekStore from '@/stores/layerPeekStore'
import useLayerSelectionStore from '@/stores/layerSelectionStore'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/ui/dropdown-menu'
import { Input } from '@/ui/input'
import { Modal } from '@/ui/modal'

const FOCUS =
    'outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring'
const LABEL =
    'text-[11px] font-bold uppercase tracking-[.06em] text-muted-foreground'

export function LayerBar(): JSX.Element | null {
    const keymap = useKeymapStore((s) => s.keymap)
    const setKeymap = useKeymapDraftSetter()
    // Read-only (behind-dongle node) views can switch layers but not edit them.
    const editable = useFeatureAvailable('editable')
    const selectedLayerIndex = useLayerSelectionStore(
        (s) => s.selectedLayerIndex,
    )
    const setPeek = useLayerPeekStore((s) => s.setPeek)
    const { add, duplicate, remove, handleSaveNewLabel, selectionChanged } =
        useLayerActions({ keymap, setKeymap })
    const { dragSourceIndex, dragOverIndex, handlersFor } = useLayerDragReorder(
        { setKeymap },
    )
    const [renaming, setRenaming] = useState<{
        id: number
        name: string
    } | null>(null)

    const layers = keymap?.layers ?? []
    useClampedLayerSelection(layers.length)
    if (!keymap) return null

    const canAdd = editable && (keymap.availableLayers || 0) > 0
    const canRemove = editable && layers.length > 1

    return (
        <div
            role="group"
            aria-label="Layers"
            data-coach="layers"
            className="flex flex-wrap items-center gap-2"
        >
            <span className={cn(LABEL, 'mr-1')}>Layer</span>
            {layers.map((layer, i) => {
                const name = layer.name || i.toLocaleString()
                const active = i === selectedLayerIndex
                return (
                    <div
                        key={layer.id ?? i}
                        className={cn(
                            'flex',
                            dragSourceIndex === i && 'opacity-50',
                            dragOverIndex === i &&
                                dragSourceIndex !== i &&
                                'outline-2 outline-offset-2 outline-dashed outline-foreground',
                        )}
                        onMouseEnter={(): void => setPeek(i)}
                        onMouseLeave={(): void => setPeek(null)}
                        {...(editable ? handlersFor(i) : {})}
                    >
                        <button
                            type="button"
                            aria-pressed={active}
                            onClick={(): void => selectionChanged(i)}
                            className={cn(
                                'inline-flex h-10 items-center gap-2 border px-3.5 text-[13px] font-bold uppercase transition-colors',
                                active
                                    ? 'border-foreground bg-foreground text-background'
                                    : 'border-border bg-card text-foreground hover:border-foreground',
                                FOCUS,
                            )}
                        >
                            <span
                                aria-hidden
                                className="size-2.5 shrink-0"
                                style={{ background: layerAccent(i) }}
                            />
                            {name}
                        </button>
                        {active && editable && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button
                                        type="button"
                                        aria-label={`${name} layer options`}
                                        className={cn(
                                            'inline-flex h-10 w-8 items-center justify-center border border-l-0 border-foreground bg-foreground text-background',
                                            FOCUS,
                                        )}
                                    >
                                        <ChevronDown
                                            aria-hidden
                                            className="size-4"
                                        />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start">
                                    <DropdownMenuItem
                                        onSelect={(): void =>
                                            setRenaming({ id: layer.id, name })
                                        }
                                    >
                                        <Pencil />
                                        Rename…
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        disabled={!canAdd}
                                        onSelect={(): void => duplicate(i)}
                                    >
                                        <Copy />
                                        Duplicate
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        variant="destructive"
                                        disabled={!canRemove}
                                        onSelect={(): void => remove(i)}
                                    >
                                        <Trash />
                                        Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>
                )
            })}
            {editable && (
                <button
                    type="button"
                    onClick={add}
                    disabled={!canAdd}
                    className={cn(
                        'inline-flex h-10 items-center gap-1.5 border border-dashed border-muted-foreground px-3.5 text-[13px] font-bold uppercase text-foreground transition-colors hover:border-foreground disabled:pointer-events-none disabled:opacity-40',
                        FOCUS,
                    )}
                >
                    <Plus aria-hidden className="size-3.5" />
                    Add layer
                </button>
            )}
            {renaming && (
                <RenameLayerDialog
                    name={renaming.name}
                    onSave={(next): void =>
                        handleSaveNewLabel(renaming.id, renaming.name, next)
                    }
                    onClose={(): void => setRenaming(null)}
                />
            )}
        </div>
    )
}

function RenameLayerDialog({
    name,
    onSave,
    onClose,
}: {
    name: string
    onSave: (next: string) => void
    onClose: () => void
}): JSX.Element {
    const [value, setValue] = useState(name)
    const fieldId = useId()
    const save = (): void => {
        const next = value.trim()
        if (next && next !== name) onSave(next)
    }
    return (
        <Modal
            opened
            onClose={onClose}
            onOk={save}
            success="Rename"
            title="Rename layer"
            customModalBoxClass="w-11/14 max-w-md"
        >
            <div className="flex flex-col gap-2">
                <label htmlFor={fieldId} className={LABEL}>
                    Layer name
                </label>
                <Input
                    id={fieldId}
                    defaultValue={name}
                    // eslint-disable-next-line jsx-a11y/no-autofocus -- the dialog opens only to rename; focus expected.
                    autoFocus
                    onChange={(e): void => setValue(e.target.value)}
                    onKeyDown={(e): void => {
                        if (e.key === 'Enter') {
                            save()
                            onClose()
                        }
                    }}
                />
            </div>
        </Modal>
    )
}
