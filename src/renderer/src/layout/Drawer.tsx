import { useLayout } from '@/hooks/use-layouts'
import { PhysicalLayoutPicker } from '@/features/keymap/layout-picker/PhysicalLayoutPicker'
import { LayerPicker } from '@/features/keymap/layer-picker/LayerPicker'
import { KeyTypeLegend } from '@/features/keymap/keyboard/KeyTypeLegend'
import {
    useKeymapDraftSetter,
    useKeymapLoader,
    useSelectPhysicalLayout,
} from '@/features/keymap/useKeymapLoader'
import useUserSettingsStore from '@/stores/userSettingsStore'
import useKeymapStore from '@/stores/keymapStore'
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarFooter,
} from '@/ui/sidebar'
import { DeviceMenu } from '@/features/connection/device-menu/DeviceMenu'
import { TrafficLightInset } from '@/layout/TrafficLightInset'
import { useFeatureAvailable } from '@/features/firmware/useFeatureAvailable'

// The classic editor's sidebar. The keymap loading it used to own lives in
// useKeymapLoader, so the NovelKeys shell (layout/shell) can run without it.
export function Drawer(): JSX.Element {
    // Field-scoped selectors: a bare useXStore() subscribes to the whole store
    // and re-renders the sidebar on every unrelated field change (lock state,
    // key catalog, undo/redo stack pushes…).
    const capStyle = useUserSettingsStore((s) => s.capStyle)
    // Read-only (behind-dongle node) views disable every layer-editing affordance.
    const editable = useFeatureAvailable('editable')
    const keymap = useKeymapStore((s) => s.keymap)
    const layout = useLayout()
    const { layouts, selectedPhysicalLayoutIndex } = layout
    const layerPickerSetKeymap = useKeymapDraftSetter()
    const doSelectPhysicalLayout = useSelectPhysicalLayout(layout)
    useKeymapLoader(layout)

    return (
        <Sidebar collapsible="offcanvas" variant="sidebar">
            <SidebarContent className="pt-2">
                {/* macOS traffic lights float over the window's top-left —
                    which in the editor is THIS sidebar, not the header. Push
                    the layout picker below them (no-op elsewhere). */}
                <TrafficLightInset variant="block" />
                <SidebarGroup>
                    {layouts && (
                        <PhysicalLayoutPicker
                            layouts={layouts}
                            selectedPhysicalLayoutIndex={
                                selectedPhysicalLayoutIndex
                            }
                            onPhysicalLayoutClicked={doSelectPhysicalLayout}
                        />
                    )}
                </SidebarGroup>
                <SidebarGroup data-coach="layers">
                    {keymap && (
                        <LayerPicker
                            layers={keymap.layers}
                            keymap={keymap}
                            setKeymap={layerPickerSetKeymap}
                            editable={editable}
                            canAdd={
                                editable && (keymap.availableLayers || 0) > 0
                            }
                            canRemove={
                                editable && (keymap.layers?.length || 0) > 1
                            }
                        />
                    )}
                </SidebarGroup>
                {/* Type colours only mean something on caps that carry them;
                    the NK65v2 caps are printed like the real set. */}
                {capStyle !== 'nk65' && (
                    <SidebarGroup className="mt-auto">
                        <KeyTypeLegend />
                    </SidebarGroup>
                )}
            </SidebarContent>
            <SidebarFooter>
                <DeviceMenu />
            </SidebarFooter>
        </Sidebar>
    )
}
