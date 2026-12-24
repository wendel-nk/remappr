import { afterEach, describe, expect, it, vi } from 'vitest'
import { UserCancelledError } from '@firmware'
import { requestAndConnect } from './web-hid'

// The barrel pulls in the ZMK client, which Node can't load.
vi.mock('@firmware', () => ({ UserCancelledError: class extends Error {} }))

afterEach(() => vi.unstubAllGlobals())

describe('web-hid requestAndConnect', () => {
    // WebHID resolves to an empty list where Web Serial rejects.
    it('reports a closed picker as a cancel, not an error', async () => {
        vi.stubGlobal('navigator', { hid: { requestDevice: async () => [] } })
        await expect(requestAndConnect([])).rejects.toBeInstanceOf(
            UserCancelledError,
        )
    })
})
