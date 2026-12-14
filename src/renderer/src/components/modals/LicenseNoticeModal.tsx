import NOTICE from '../../../../../NOTICE?raw'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/ui/dialog'

// The License link in the keyboard screens' footer, opening Remappr's NOTICE.
// Its trigger is a real button, so it can be reached from the keyboard and
// takes the focus back when the notice closes. The notice keeps the app's
// modal look (ui/modal.tsx).
export function LicenseNoticeModal(): JSX.Element {
    return (
        <Dialog>
            <DialogTrigger className="cursor-pointer underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                License
            </DialogTrigger>
            <DialogContent className="top-[7vh] max-h-[86vh] w-11/14 max-w-4xl translate-y-0 overflow-y-auto rounded-2xl shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)]">
                <DialogHeader className="border-b pb-4 text-left">
                    <DialogTitle>License</DialogTitle>
                    <DialogDescription>
                        Remappr is released under the open source Apache 2.0
                        license. A copy of the NOTICE file from the Remappr
                        repository is included here:
                    </DialogDescription>
                </DialogHeader>
                <pre className="m-4 font-mono text-xs">{NOTICE}</pre>
            </DialogContent>
        </Dialog>
    )
}
