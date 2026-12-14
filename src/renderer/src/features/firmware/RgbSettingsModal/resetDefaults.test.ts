import { describe, expect, it, vi } from 'vitest'

import { resetButtonState, resetUnavailableReason } from './resetDefaults'

describe('resetButtonState', () => {
    it('runs the reset when the binding knows its defaults', () => {
        const onReset = vi.fn()
        const notify = vi.fn()
        const state = resetButtonState(onReset, undefined, notify)
        expect(state.unavailable).toBe(false)
        expect(state.title).toBeUndefined()
        state.onClick()
        expect(onReset).toHaveBeenCalledOnce()
        expect(notify).not.toHaveBeenCalled()
    })

    it('is unavailable with the reason when there is no reset', () => {
        const reason = resetUnavailableReason('Undo changes')
        const state = resetButtonState(undefined, reason, vi.fn())
        expect(state.unavailable).toBe(true)
        expect(state.title).toBe(reason)
    })

    it('tells the reason when an unavailable button is pressed (touch, keyboard)', () => {
        const reason = resetUnavailableReason()
        const notify = vi.fn()
        resetButtonState(undefined, reason, notify).onClick()
        expect(notify).toHaveBeenCalledWith(reason)
    })

    it('always gives an unavailable button a reason', () => {
        expect(
            resetButtonState(undefined, undefined, vi.fn()).title,
        ).toBeTruthy()
    })
})

describe('resetUnavailableReason', () => {
    it('names the undo button only when the keyboard has one', () => {
        expect(resetUnavailableReason('Undo changes')).toContain(
            'Use Undo changes',
        )
        expect(resetUnavailableReason('Discard')).toContain('Use Discard')
        expect(resetUnavailableReason()).not.toContain('Use ')
    })
})
