import { describe, expect, it } from 'vitest'

import { leavePlan } from './leavePlan'

describe('leavePlan', () => {
    it('leaves at once when nothing is waiting to be saved', () => {
        expect(
            leavePlan({ managed: true, autosave: false, unsaved: false }),
        ).toBe('leave')
        expect(
            leavePlan({ managed: true, autosave: true, unsaved: false }),
        ).toBe('leave')
    })

    it('leaves at once where edits never wait, as in the demo', () => {
        expect(
            leavePlan({ managed: false, autosave: false, unsaved: true }),
        ).toBe('leave')
    })

    it('saves edits that auto-save before leaving', () => {
        expect(
            leavePlan({ managed: true, autosave: true, unsaved: true }),
        ).toBe('save-first')
    })

    it('asks before leaving edits that wait for Save to keyboard', () => {
        expect(
            leavePlan({ managed: true, autosave: false, unsaved: true }),
        ).toBe('confirm')
    })
})
