// Pattern check: no GoF pattern (-) — rejected — a static brand mark as a
// presentational component; no logic.
//
// The Yiancar Designs mark, shown at the foot of a connected keyboard's
// sections, but not on the start page or the mouse's screens. The PNG is used
// as a mask over the current text colour, so the mark follows the theme as
// the NovelKeys logo does.
import type { CSSProperties } from 'react'

import { cn } from '@/lib/cn'
import mark from '@/assets/yiancar-designs.png'

const MASK: CSSProperties = {
    aspectRatio: '268 / 49',
    maskImage: `url(${mark})`,
    WebkitMaskImage: `url(${mark})`,
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
}

export function YiancarDesignsLogo({
    className,
}: {
    className?: string
}): JSX.Element {
    return (
        <span
            role="img"
            aria-label="Yiancar Designs"
            className={cn('inline-block h-6 bg-current', className)}
            style={MASK}
        />
    )
}
