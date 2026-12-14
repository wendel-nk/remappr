// Pattern check: no GoF pattern (-) — rejected — presentational page over
// the mouse store and recoverWith.
//
// A mouse found in update mode: an update was interrupted, so it can only
// take firmware until one installs. Offers the latest firmware or a file.
import type { ChangeEvent } from 'react'

import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import {
    BUTTON_PRIMARY,
    BUTTON_SECONDARY,
    BUTTON_TEXT,
    PAGE_LEDE,
    PAGE_TITLE,
    PANEL,
} from '@/features/sections/styles'
import { MouseArt } from './MouseArt'
import { disconnectMouse, readFirmwareFile, recoverWith } from './mouseSession'
import { FirmwareProgress } from './pages/FirmwareProgress'

export function MouseRecovery(): JSX.Element {
    const latest = useMouseStore((s) => s.latest)
    const updating = useMouseStore((s) => s.updating)

    const pickFile = (e: ChangeEvent<HTMLInputElement>): void => {
        const file = e.currentTarget.files?.[0]
        e.currentTarget.value = ''
        if (file) void recoverWith(() => readFirmwareFile(file))
    }

    return (
        <section
            className={cn(
                PANEL,
                'mx-auto flex w-full max-w-[860px] flex-wrap items-center gap-8 p-8',
            )}
        >
            <div className="w-[120px] shrink-0">
                <MouseArt logo={false} />
            </div>
            <div className="flex min-w-[280px] flex-1 flex-col gap-4">
                <div>
                    <h2 className={PAGE_TITLE}>Your mouse is in update mode</h2>
                    <p className={PAGE_LEDE}>
                        It switches to this mode while firmware installs, and
                        stays in it if an update was interrupted. Install the
                        firmware again to bring it back.
                    </p>
                </div>
                <FirmwareProgress />
                {!updating && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        {latest && (
                            <button
                                type="button"
                                onClick={(): void =>
                                    void recoverWith(() => latest.download())
                                }
                                className={BUTTON_PRIMARY}
                            >
                                Install latest firmware
                            </button>
                        )}
                        <label
                            className={cn(BUTTON_SECONDARY, 'cursor-pointer')}
                        >
                            Install from a file
                            <input
                                type="file"
                                accept=".bin"
                                onChange={pickFile}
                                className="sr-only"
                            />
                        </label>
                        <button
                            type="button"
                            onClick={(): void => void disconnectMouse()}
                            className={BUTTON_TEXT}
                        >
                            Disconnect
                        </button>
                    </div>
                )}
            </div>
        </section>
    )
}
