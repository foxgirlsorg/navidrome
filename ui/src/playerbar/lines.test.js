import { activeLine, clock, parseLyrics } from './lines'

describe('player bar lyrics', () => {
  it('prefers synced lyrics and applies their offset', () => {
    const all = [
      { synced: false, line: [{ value: 'plain' }] },
      { synced: true, offset: 100, line: [{ start: 1100, value: 'a' }, {}] },
    ]
    expect(parseLyrics(all)).toEqual({
      synced: true,
      lines: [
        { start: 1000, text: 'a' },
        { start: -100, text: '♪' },
      ],
    })
    expect(parseLyrics(undefined)).toBeNull()
    expect(parseLyrics([])).toBeNull()
  })

  it('finds the line being sung', () => {
    const lines = [{ start: 1000 }, { start: 2000 }]
    expect(activeLine(lines, 500)).toBe(-1)
    expect(activeLine(lines, 2000)).toBe(1)
  })

  it('writes times as minutes and seconds', () => {
    expect(clock(84.9)).toBe('1:24')
  })
})
