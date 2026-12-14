// Pattern check: no GoF pattern (-) — rejected — page composition over the
// mouse store and the firmware and reset actions; confirm dialogs only.
//
// Device: the connected mouse (how it's connected, battery, firmware,
// disconnect), then firmware updates and factory settings, laid out like the
// keyboard's Device page.
import { useState, type ChangeEvent, type ReactNode } from 'react'

import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import { Modal } from '@/ui/modal'
import {
    BUTTON_DANGER,
    BUTTON_LINK,
    BUTTON_PRIMARY,
    BUTTON_SECONDARY,
    LABEL,
    PANEL,
} from '@/features/sections/styles'
import { MouseArt } from '../MouseArt'
import { DEVICE, FIRMWARE } from '../nkm1/config.js'
import { formatVersion } from '../nkm1/firmware.js'
import {
    disconnectMouse,
    factoryReset,
    installFirmware,
    readFirmwareFile,
} from '../mouseSession'
import { FirmwareProgress } from './FirmwareProgress'

const shortVersion = (label: string): string => label.replace(/^v/i, '')

function Card({
    title,
    children,
    actions,
}: {
    title: string
    children: ReactNode
    actions?: ReactNode
}): JSX.Element {
    return (
        <section className={cn(PANEL, 'flex flex-col gap-2.5 px-6 py-[22px]')}>
            <h2 className="m-0 text-[20px] font-bold uppercase leading-[26px]">
                {title}
            </h2>
            {children}
            {actions && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    {actions}
                </div>
            )}
        </section>
    )
}

const NOTE =
    'm-0 max-w-[640px] text-[15px] leading-[22px] text-muted-foreground'

/** What the firmware card says and offers, as on the NK-M1 page. */
function useFirmwareStatus(): {
    latestText: string
    note: string | null
    update: string | null
} {
    const info = useMouseStore((s) => s.info)
    const latest = useMouseStore((s) => s.latest)
    const wireless = useMouseStore((s) => s.wireless)
    const installed = info?.firmware ?? 0
    if (!FIRMWARE)
        return {
            latestText: '–',
            note: `Firmware updates for the ${DEVICE.product} aren’t available here yet.`,
            update: null,
        }
    if (latest === undefined)
        return { latestText: 'Checking…', note: null, update: null }
    const newer = !!latest && latest.version > installed
    if (wireless)
        return {
            latestText: latest
                ? shortVersion(latest.versionLabel)
                : formatVersion(installed),
            note: newer
                ? 'A newer version is available. Plug the mouse in with its USB cable and connect again to install it. Updates can’t be sent through the receiver.'
                : 'Your mouse is up to date. Firmware updates need the USB cable, since they can’t be sent through the receiver.',
            update: null,
        }
    if (!latest)
        return {
            latestText: formatVersion(installed),
            note: 'Your mouse has the newest firmware we’ve published.',
            update: null,
        }
    return {
        latestText: shortVersion(latest.versionLabel),
        note: newer
            ? latest.notes || 'A newer version is available.'
            : 'Your mouse is up to date.',
        update: newer ? shortVersion(latest.versionLabel) : null,
    }
}

export function MouseDevicePage(): JSX.Element | null {
    const product = useMouseStore((s) => s.product)
    const demo = useMouseStore((s) => s.demo)
    const wireless = useMouseStore((s) => s.wireless)
    const link = useMouseStore((s) => s.link)
    const info = useMouseStore((s) => s.info)
    const latest = useMouseStore((s) => s.latest)
    const updating = useMouseStore((s) => s.updating)
    const fw = useFirmwareStatus()
    const [confirm, setConfirm] = useState<
        | { kind: 'reset' }
        | { kind: 'update' }
        | { kind: 'file'; file: File }
        | null
    >(null)

    if (!info) return null

    const connection = demo
        ? wireless
            ? 'Simulated receiver'
            : 'Simulated cable'
        : wireless
          ? '2.4 GHz receiver'
          : 'USB cable'
    const facts: [string, string][] = [
        ['Connection', connection],
        ...(wireless
            ? ([
                  [
                      'Battery',
                      link?.online ? `${link.battery}%` : 'Mouse asleep',
                  ],
              ] as [string, string][])
            : []),
        ['Firmware', formatVersion(info.firmware)],
        ['Sensor', DEVICE.sensor],
    ]

    const pickFile = (e: ChangeEvent<HTMLInputElement>): void => {
        const file = e.currentTarget.files?.[0]
        e.currentTarget.value = ''
        if (file) setConfirm({ kind: 'file', file })
    }

    const confirmText =
        confirm?.kind === 'reset'
            ? {
                  title: 'Reset to factory settings?',
                  body: 'Every profile goes back to how the mouse shipped. You can’t undo this.',
                  ok: 'Reset',
              }
            : confirm
              ? {
                    title: `Install firmware ${
                        confirm.kind === 'file'
                            ? `from ${confirm.file.name}`
                            : (fw.update ?? '')
                    }?`,
                    body: 'This takes about a minute. Keep the mouse plugged in and this page open until it finishes. The mouse won’t respond while it updates.',
                    ok: 'Install',
                }
              : null

    const onConfirm = (): void => {
        if (!confirm) return
        if (confirm.kind === 'reset') void factoryReset()
        else if (confirm.kind === 'update' && latest)
            void installFirmware(() => latest.download())
        else if (confirm.kind === 'file') {
            const { file } = confirm
            void installFirmware(() => readFirmwareFile(file))
        }
    }

    return (
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-start gap-6">
            <aside
                aria-label="Connected mouse"
                className={cn(
                    PANEL,
                    'flex max-w-[400px] flex-[1_1_320px] flex-col gap-[18px] p-6',
                )}
            >
                <div className="mx-auto w-[150px] pb-1.5 pt-1">
                    <MouseArt label={product} />
                </div>
                <div>
                    <h2 className="m-0 text-[28px] font-bold uppercase leading-[34px]">
                        {product}
                    </h2>
                    <p className="mt-1 flex items-center gap-2 text-[14px] font-semibold">
                        <span
                            aria-hidden
                            className="size-2 rounded-full bg-[var(--nk-live)]"
                        />
                        {demo ? 'Demo mouse' : 'Connected'}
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
                <button
                    type="button"
                    disabled={updating}
                    onClick={(): void => void disconnectMouse()}
                    className={cn(BUTTON_SECONDARY, 'w-full')}
                >
                    {demo ? 'Exit demo' : 'Disconnect'}
                </button>
            </aside>

            <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
                <Card title="Firmware">
                    <dl className="m-0 mb-1 flex gap-10">
                        <div>
                            <dt className={LABEL}>Installed</dt>
                            <dd className="m-0 mt-1 text-[20px] font-bold">
                                {formatVersion(info.firmware)}
                            </dd>
                        </div>
                        <div>
                            <dt className={LABEL}>Latest</dt>
                            <dd className="m-0 mt-1 text-[20px] font-bold">
                                {fw.latestText}
                            </dd>
                        </div>
                    </dl>
                    {fw.note && <p className={NOTE}>{fw.note}</p>}
                    {fw.update && !updating && (
                        <div className="mt-1.5">
                            <button
                                type="button"
                                onClick={(): void =>
                                    setConfirm({ kind: 'update' })
                                }
                                className={BUTTON_PRIMARY}
                            >
                                Update to {fw.update}
                            </button>
                        </div>
                    )}
                    <FirmwareProgress />
                    {!wireless && FIRMWARE && !updating && (
                        <details className="mt-1.5">
                            <summary
                                className={cn(BUTTON_LINK, 'cursor-pointer')}
                            >
                                Install from a file
                            </summary>
                            <div className="flex flex-col items-start gap-2.5 pt-2">
                                <p className={NOTE}>
                                    Use this only with a firmware file you got
                                    from us. Installing the wrong file can stop
                                    the mouse from working until it’s
                                    reinstalled.
                                </p>
                                <label
                                    className={cn(
                                        BUTTON_SECONDARY,
                                        'cursor-pointer',
                                    )}
                                >
                                    Choose firmware file
                                    <input
                                        type="file"
                                        accept=".bin"
                                        onChange={pickFile}
                                        className="sr-only"
                                    />
                                </label>
                            </div>
                        </details>
                    )}
                </Card>

                <Card
                    title="Factory settings"
                    actions={
                        <button
                            type="button"
                            disabled={updating}
                            onClick={(): void => setConfirm({ kind: 'reset' })}
                            className={BUTTON_DANGER}
                        >
                            Reset to factory settings
                        </button>
                    }
                >
                    <p className={NOTE}>
                        Puts every profile back to how the mouse shipped: DPI
                        stages, polling rate, buttons, macros and sensor
                        options.
                    </p>
                </Card>
            </div>

            {confirmText && (
                <Modal
                    opened
                    onClose={(): void => setConfirm(null)}
                    onOk={onConfirm}
                    success={confirmText.ok}
                    close="Cancel"
                    title={confirmText.title}
                    description={confirmText.body}
                />
            )}
        </div>
    )
}
