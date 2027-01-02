import { describe, expect, it } from 'vitest'
import { further, runsLow } from './endless'

const queue = Array.from({ length: 60 }, (_, i) => ({
  uuid: `u${i}`,
  trackId: `${i}`,
  name: `Song ${i}`,
  singer: 'Ann',
}))
const song = (id, title = `Song ${id}`) => ({ id, title, artist: 'Ann' })

describe('endless queue', () => {
  it('goes on with new songs, and repeats only what was long ago', () => {
    const ids = (found) => further(found, queue).map((s) => s.id)
    expect(ids([song('3'), song('new')])).toEqual(['new'])
    expect(ids([song('other', 'SONG 3'), song('new')])).toEqual(['new'])
    expect(ids([song('3'), song('30')])).toEqual(['3'])
  })

  it('needs songs near its end, unless it repeats or the user does not want it', () => {
    const state = { queue, current: queue[49], mode: 'order', endless: true }
    expect(runsLow(state)).toBe(true)
    expect(runsLow({ ...state, current: queue[48] })).toBe(false)
    expect(runsLow({ ...state, mode: 'orderLoop' })).toBe(false)
    expect(runsLow({ ...state, endless: false })).toBe(false)
    expect(runsLow({ ...state, current: {} })).toBe(false)
  })
})
