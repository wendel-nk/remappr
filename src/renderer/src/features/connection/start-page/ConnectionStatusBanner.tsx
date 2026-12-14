import { AlertCircle } from 'lucide-react'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/ui/card'
import { ExternalLink } from '@/components/ExternalLink'

export function ConnectionStatusBanner(): JSX.Element {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <Card className="w-full max-w-lg">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                        <AlertCircle className="h-8 w-8 text-destructive" />
                    </div>
                    <CardTitle>Browser Not Supported</CardTitle>
                    <CardDescription>
                        Your browser doesn&apos;t support the required features.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        The configurator uses{' '}
                        <ExternalLink href="https://caniuse.com/webhid">
                            WebHID
                        </ExternalLink>{' '}
                        and{' '}
                        <ExternalLink href="https://caniuse.com/web-serial">
                            Web Serial
                        </ExternalLink>{' '}
                        to connect to keyboards and the NK-M1 mouse.
                    </p>
                    <p className="text-sm font-medium">
                        To use the configurator, open this page in a supported
                        browser like Chrome or Edge.
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
