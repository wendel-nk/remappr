// Pattern check: no GoF pattern (-) — rejected — page composition over the
// mouse store and the sensor actions; no abstraction.
//
// Sensor: lift-off distance, then the sensor's on/off options, each with a
// line on what it does. Each change goes to the mouse at once.
import { cn } from '@/lib/cn'
import useMouseStore from '@/stores/mouseStore'
import { Segmented, Switch } from '@/features/sections/controls'
import { PANEL } from '@/features/sections/styles'
import { DEVICE } from '../nkm1/config.js'
import { setLiftOff, setSensorToggle, type SensorToggle } from '../mouseSession'

const TOGGLES: { key: SensorToggle; title: string; note: string }[] = [
    {
        key: 'motionSync',
        title: 'Motion sync',
        note: 'Lines sensor readings up with each report for steadier tracking. Adds about half a millisecond of delay.',
    },
    {
        key: 'ripple',
        title: 'Ripple control',
        note: 'Smooths small jitters at high DPI. Adds a little delay.',
    },
    {
        key: 'angleSnap',
        title: 'Angle snapping',
        note: 'Straightens slightly wobbly horizontal and vertical movements. Most players leave this off.',
    },
    {
        key: 'highFps',
        title: 'High-speed sensor mode',
        note: 'Runs the sensor at 20,000 frames per second for the quickest response to fast flicks.',
    },
]

const TITLE = 'm-0 text-[20px] font-bold uppercase leading-[26px]'
const NOTE =
    'm-0 max-w-[640px] text-[15px] leading-[22px] text-muted-foreground'

export function SensorPage(): JSX.Element | null {
    const params = useMouseStore((s) => s.params)
    if (!params) return null
    const liftOff = DEVICE.liftOff ?? []

    return (
        <>
            {liftOff.length > 0 && (
                <section
                    aria-labelledby="mouse-lod-title"
                    className={cn(
                        PANEL,
                        'flex flex-col gap-2.5 px-6 py-[22px]',
                    )}
                >
                    <h2 id="mouse-lod-title" className={TITLE}>
                        Lift-off distance
                    </h2>
                    <p className={NOTE}>
                        How high you can lift the mouse before it stops
                        tracking. Lower suits players who reposition often.
                    </p>
                    <div className="mt-1.5">
                        <Segmented
                            label="Lift-off distance"
                            options={liftOff.map((mm, i) => ({
                                value: String(i),
                                label: `${mm} mm`,
                            }))}
                            value={String(params.liftOff)}
                            onChange={(v): void => void setLiftOff(Number(v))}
                        />
                    </div>
                </section>
            )}

            <section
                aria-label="Sensor options"
                className={cn(PANEL, 'px-6 py-1.5')}
            >
                {TOGGLES.map((t) => (
                    <div
                        key={t.key}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 border-b border-border py-5 last:border-b-0"
                    >
                        <div>
                            <h3 className="m-0 text-[15px] font-bold uppercase">
                                {t.title}
                            </h3>
                            <p className="mb-0 mt-1 max-w-[60ch] text-[14px] leading-5 text-muted-foreground">
                                {t.note}
                            </p>
                        </div>
                        <Switch
                            checked={params[t.key]}
                            onChange={(on): void =>
                                void setSensorToggle(t.key, on)
                            }
                        >
                            <span className="sr-only">{t.title}</span>
                            <span aria-hidden className="w-7">
                                {params[t.key] ? 'On' : 'Off'}
                            </span>
                        </Switch>
                    </div>
                ))}
            </section>
        </>
    )
}
