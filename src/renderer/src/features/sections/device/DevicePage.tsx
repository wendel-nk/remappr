// Pattern check: no GoF pattern (-) — rejected — page composition over the
// existing device actions, export dialog and settings dialogs; no abstraction.
//
// Device: the connected keyboard (connection, layout, firmware, disconnect)
// and everything about the device rather than its keymap: backup and
// firmware export, restoring stock settings, and the firmware-specific
// settings dialogs the classic toolbar and device menu held (wireless,
// unicode input, advanced mode, cluster, node, link profile, layout files).
import {
    lazy,
    useId,
    useState,
    type ComponentType,
    type LazyExoticComponent,
    type ReactNode,
} from 'react'
import { ArrowUpRight, Download, RotateCcw } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'

import { MountOnDemand } from '@/components/MountOnDemand'
import { Download as ExportDialog } from '@/components/modals/Download'
import { applyRestore } from '@/features/connection/applyRestore'
import { useResetSettings } from '@/features/connection/device-menu/useResetSettings'
import { SideloadAction } from '@/features/firmware/SideloadAction'
import {
    FEATURE_PROBES,
    type Feature,
} from '@/features/firmware/useFeatureAvailable'
import { usePhysicalLayoutChoice } from '@/layout/shell/physicalLayout'
import { useLeaveKeyboard } from '@/layout/shell/useLeaveKeyboard'
import { cn } from '@/lib/cn'
import useConnectionStore from '@/stores/connectionStore'
import useProfileBackupStore, { backupKey } from '@/stores/profileBackupStore'
import useUserSettingsStore from '@/stores/userSettingsStore'
import { Modal } from '@/ui/modal'
import { Switch } from '../controls'
import { MiniBoard } from '../MiniBoard'
import {
    BUTTON_DANGER,
    BUTTON_PRIMARY,
    BUTTON_SECONDARY,
    BUTTON_LINK,
    FOCUS,
    LABEL,
    PANEL,
} from '../styles'

interface DialogProps {
    opened: boolean
    onClose: () => void
}
type LazyDialog = LazyExoticComponent<ComponentType<DialogProps>>
const lazyDialog = (
    load: () => Promise<ComponentType<DialogProps>>,
): LazyDialog => lazy(async () => ({ default: await load() }))

/** Firmware-specific settings, each shown only when the keyboard has it. */
const SETTINGS: {
    id: string
    feature: Feature
    label: string
    Dialog: LazyDialog
}[] = [
    {
        id: 'wireless',
        feature: 'wireless',
        label: 'Wireless',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/WirelessSettingsModal').then(
                (m) => m.WirelessSettingsModal,
            ),
        ),
    },
    {
        id: 'advanced',
        feature: 'advanced',
        label: 'Advanced mode',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/AdvancedSettingsModal').then(
                (m) => m.AdvancedSettingsModal,
            ),
        ),
    },
    {
        id: 'unicode',
        feature: 'unicode',
        label: 'Unicode input',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/UnicodeInputModal').then(
                (m) => m.UnicodeInputModal,
            ),
        ),
    },
    {
        id: 'cluster',
        feature: 'cluster',
        label: 'Cluster',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/ClusterDiagnosticsModal').then(
                (m) => m.ClusterDiagnosticsModal,
            ),
        ),
    },
    {
        id: 'node-config',
        feature: 'limits',
        label: 'Node & cluster',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/NodeConfigModal').then(
                (m) => m.NodeConfigModal,
            ),
        ),
    },
    {
        id: 'link-profile',
        feature: 'limits',
        label: 'Link profile',
        Dialog: lazyDialog(() =>
            import('@/features/firmware/LinkProfileModal').then(
                (m) => m.LinkProfileModal,
            ),
        ),
    },
]

function Card({
    title,
    children,
    actions,
}: {
    title: string
    children: ReactNode
    actions: ReactNode
}): JSX.Element {
    return (
        <section className={cn(PANEL, 'flex flex-col gap-2.5 px-6 py-[22px]')}>
            <h2 className="m-0 text-[20px] font-bold uppercase leading-[26px]">
                {title}
            </h2>
            <p className="m-0 max-w-[640px] text-[15px] leading-[22px] text-muted-foreground">
                {children}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                {actions}
            </div>
        </section>
    )
}

export function DevicePage(): JSX.Element | null {
    const { service, communication, deviceName, lastConnectedDevice } =
        useConnectionStore(
            useShallow((s) => ({
                service: s.service,
                communication: s.communication,
                deviceName: s.deviceName,
                lastConnectedDevice: s.lastConnectedDevice,
            })),
        )
    const autoConnectDeviceId = useUserSettingsStore(
        (s) => s.autoConnectDeviceId,
    )
    const setAutoConnectDeviceId = useUserSettingsStore(
        (s) => s.setAutoConnectDeviceId,
    )
    const backups = useProfileBackupStore((s) => s.backups)
    const layoutChoice = usePhysicalLayoutChoice()
    const resetSettings = useResetSettings()
    const [exportOpen, setExportOpen] = useState(false)
    const [confirmReset, setConfirmReset] = useState(false)
    const [dialog, setDialog] = useState<string | null>(null)
    const pairNoteId = useId()
    // Disconnect and Pair another keyboard, back to the start page.
    const { leave, confirm } = useLeaveKeyboard()

    if (!service) return null

    const demo = !!service.capabilities.demo
    const readOnly = !!service.capabilities.readOnly
    const name =
        deviceName?.trim() || service.deviceInfo.name?.trim() || 'Keyboard'
    const deviceKey = backupKey(service, lastConnectedDevice?.id)
    const backup = backups[deviceKey]
    const canRestoreBackup =
        !readOnly && !!service.capabilities.profileRestore && !!backup
    const autoConnectId = lastConnectedDevice?.id ?? null

    const layouts = layoutChoice?.layouts ?? []
    const layout = layouts[layoutChoice?.selected ?? 0]
    const settings = SETTINGS.filter(
        (s) => !!FEATURE_PROBES[s.feature](service),
    )
    const firmware = [
        service.deviceInfo.firmware.toUpperCase(),
        service.deviceInfo.firmwareVersion,
    ]
        .filter(Boolean)
        .join(' ')

    const facts: [string, ReactNode][] = [
        [
            'Connection',
            demo ? 'Simulated' : communication === 'ble' ? 'Bluetooth' : 'USB',
        ],
        [
            'Layout',
            layouts.length > 1 && layoutChoice ? (
                <select
                    aria-label="Physical layout"
                    value={layoutChoice.selected}
                    onChange={(e): void =>
                        layoutChoice.select(Number(e.target.value))
                    }
                    className={cn(
                        'h-9 border border-border bg-card px-2 text-[14px] font-semibold',
                        FOCUS,
                    )}
                >
                    {layouts.map((l, i) => (
                        <option key={l.id ?? i} value={i}>
                            {l.name || `Layout ${i + 1}`}
                        </option>
                    ))}
                </select>
            ) : layout ? (
                `${layout.name ? `${layout.name}, ` : ''}${layout.keys.length} keys`
            ) : (
                '—'
            ),
        ],
        ['Firmware', demo ? 'Demo' : firmware || '—'],
    ]

    return (
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-start gap-6">
            <aside
                aria-label="Connected keyboard"
                className={cn(
                    PANEL,
                    'flex max-w-[400px] flex-[1_1_320px] flex-col gap-[18px] p-6',
                )}
            >
                <div className="pb-1.5 pt-1">
                    <MiniBoard label={name} />
                </div>
                <div>
                    <h2 className="m-0 text-[28px] font-bold uppercase leading-[34px]">
                        {name}
                    </h2>
                    <p className="mt-1 flex items-center gap-2 text-[14px] font-semibold">
                        <span
                            aria-hidden
                            className="size-2 rounded-full bg-[var(--nk-live)]"
                        />
                        {demo ? 'Demo keyboard' : 'Connected'}
                    </p>
                </div>
                <dl className="m-0">
                    {facts.map(([k, v]) => (
                        <div
                            key={k}
                            className="flex items-center justify-between gap-3 border-t border-border py-3"
                        >
                            <dt className={LABEL}>{k}</dt>
                            <dd className="m-0 text-right text-[14px] font-semibold">
                                {v}
                            </dd>
                        </div>
                    ))}
                </dl>
                {autoConnectId && (
                    <Switch
                        checked={autoConnectDeviceId === autoConnectId}
                        onChange={(on): void =>
                            setAutoConnectDeviceId(on ? autoConnectId : null)
                        }
                    >
                        Connect on launch
                    </Switch>
                )}
                <button
                    type="button"
                    onClick={leave}
                    className={cn(BUTTON_SECONDARY, 'w-full')}
                >
                    {demo ? 'Exit demo' : 'Disconnect'}
                </button>
                {/* Pairing lives on the start page, with the keyboard list. */}
                <button
                    type="button"
                    onClick={leave}
                    aria-describedby={pairNoteId}
                    className={cn(BUTTON_LINK, 'self-center')}
                >
                    Pair another keyboard
                </button>
                <p id={pairNoteId} className="sr-only">
                    Disconnects this keyboard and opens the keyboard list.
                </p>
            </aside>

            <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
                <Card
                    title="Backup & firmware"
                    actions={
                        <>
                            <button
                                type="button"
                                onClick={(): void => setExportOpen(true)}
                                className={BUTTON_PRIMARY}
                            >
                                <Download aria-hidden />
                                Export or import config
                            </button>
                            {canRestoreBackup && (
                                <button
                                    type="button"
                                    onClick={(): void =>
                                        void applyRestore(
                                            service,
                                            backup,
                                            deviceKey,
                                        )
                                    }
                                    className={BUTTON_SECONDARY}
                                >
                                    <RotateCcw aria-hidden />
                                    Restore backup
                                </button>
                            )}
                        </>
                    }
                >
                    Save your keymap, layers and macros to a file, load one back
                    in, or export a config to build or flash firmware.
                </Card>

                {settings.length > 0 && (
                    <Card
                        title="Keyboard settings"
                        actions={settings.map((s) => (
                            <button
                                key={s.id}
                                type="button"
                                onClick={(): void => setDialog(s.id)}
                                className={BUTTON_SECONDARY}
                            >
                                {s.label}
                                <ArrowUpRight aria-hidden />
                            </button>
                        ))}
                    >
                        Settings this keyboard&apos;s firmware offers beyond the
                        keymap.
                    </Card>
                )}

                {!!service.sideload?.formats.length && (
                    <Card title="Layout files" actions={<SideloadAction />}>
                        Load a layout or definition file for this keyboard.
                    </Card>
                )}

                {!readOnly && (
                    <Card
                        title="Restore stock settings"
                        actions={
                            <button
                                type="button"
                                onClick={(): void => setConfirmReset(true)}
                                className={BUTTON_DANGER}
                            >
                                Restore stock settings
                            </button>
                        }
                    >
                        Puts the keymap back the way your {name} shipped, on
                        every layer. Export a backup first if you want to keep
                        your setup.
                    </Card>
                )}
                {settings.length === 0 && (
                    <p className="m-0 border border-dashed border-muted-foreground px-5 py-4 text-[14px] leading-[21px] text-muted-foreground">
                        Wireless, link profile and node &amp; cluster settings
                        appear here on keyboards that have them.
                    </p>
                )}
            </div>

            <MountOnDemand when={exportOpen}>
                <ExportDialog
                    opened={exportOpen}
                    onClose={(): void => setExportOpen(false)}
                />
            </MountOnDemand>
            {SETTINGS.map(({ id, Dialog }) => (
                <MountOnDemand key={id} when={dialog === id}>
                    <Dialog
                        opened={dialog === id}
                        onClose={(): void => setDialog(null)}
                    />
                </MountOnDemand>
            ))}
            <Modal
                opened={confirmReset}
                onClose={(): void => setConfirmReset(false)}
                onOk={(): void => void resetSettings()}
                success="Restore stock settings"
                close="Cancel"
                title="Restore stock settings?"
                description={`This removes your changes and puts back the ${name}'s stock keymap. You can't undo it.`}
            />
            {confirm}
        </div>
    )
}
