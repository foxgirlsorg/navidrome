import { describe, expect, it } from 'vitest'
import { cycleRepeat, repeatOf } from './modes'

describe('cycleRepeat', () => {
  it('goes from off to all, to one, and back to off', () => {
    let mode
    const seen = [0, 1, 2].map(() => {
      mode = cycleRepeat(mode).data.mode
      return repeatOf(mode)
    })
    expect(seen).toEqual(['all', 'one', 'off'])
  })
})
