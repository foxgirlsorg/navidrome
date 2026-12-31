import { describe, expect, it } from 'vitest'
import {
  fillGroups,
  foldRest,
  growth,
  playsOverTime,
  ticks,
  weekHours,
} from './statsData'

const utc = (...args) => Date.UTC(...args) / 1000
const local = (...args) => new Date(...args).getTime() / 1000

describe('growth', () => {
  it('keeps empty months and accumulates the total', () => {
    const { unit, periods } = growth(
      [
        { day: utc(2025, 0, 31), songs: 3, size: 30 },
        { day: utc(2025, 2, 1), songs: 2, size: 20 },
      ],
      new Date(2025, 3, 10),
    )
    expect(unit).toBe('month')
    expect(periods.map((p) => p.songs)).toEqual([3, 0, 2, 0])
    expect(periods.map((p) => p.total)).toEqual([3, 3, 5, 5])
  })

  it('uses days for a new library and years for an old one', () => {
    const at = (day) =>
      growth([{ day, songs: 1, size: 1 }], new Date(2025, 5, 9))
    expect(at(utc(2025, 5, 1)).periods).toHaveLength(9)
    expect(at(utc(2015, 5, 1)).periods).toHaveLength(11)
  })

  it('includes rows dated in the future', () => {
    const { periods } = growth(
      [{ day: utc(2025, 5, 20), songs: 4, size: 1 }],
      new Date(2025, 5, 9),
    )
    expect(periods.map((p) => p.songs)).toEqual([4])
  })

  it('has no periods without songs', () => {
    expect(growth([]).periods).toEqual([])
  })
})

describe('plays', () => {
  it('groups by local date, weekday from Monday and hour', () => {
    const history = [
      { at: local(2025, 5, 1, 23, 45), plays: 2 }, // a Sunday
      { at: local(2025, 5, 2, 0, 0), plays: 1 },
    ]
    const { periods } = playsOverTime(history, new Date(2025, 5, 2, 12))
    expect(periods.map((p) => p.plays)).toEqual([2, 1])
    const grid = weekHours(history)
    expect(grid[6][23]).toBe(2)
    expect(grid[0][0]).toBe(1)
  })
})

describe('foldRest', () => {
  const rows = [5, 3, 2, 1].map((n) => ({
    name: `${n}`,
    songs: n,
    size: n * 10,
  }))

  it('sums what does not fit into the last row', () => {
    expect(foldRest(rows, 3, 'Other')).toEqual([
      rows[0],
      rows[1],
      { name: 'Other', songs: 3, size: 30 },
    ])
  })

  it('leaves rows that fit alone', () => {
    expect(foldRest(rows, 4, 'Other')).toBe(rows)
  })
})

describe('axes', () => {
  it('adds the groups that have no songs', () => {
    expect(
      fillGroups(
        [
          { name: '1980', songs: 1 },
          { name: '2000', songs: 2 },
        ],
        10,
      ),
    ).toEqual([
      { value: 1980, songs: 1 },
      { value: 1990, songs: 0 },
      { value: 2000, songs: 2 },
    ])
  })

  it.each([
    [1, [0, 1]],
    [3, [0, 1, 2, 3]],
    [352, [0, 100, 200, 300, 400]],
  ])(
    'ends the ticks for %i at or above it, in whole steps',
    (max, expected) => {
      expect(ticks(max)).toEqual(expected)
    },
  )
})
