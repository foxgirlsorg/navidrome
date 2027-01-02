import { applyEdit, placeIn, splices } from './shared'

const entry = (key) => ({ key, id: key, order: 0 })
const entries = (keys) => [...keys].map(entry)

describe('shared queue', () => {
  it('turns one queue into the other with an edit', () => {
    const before = entries('abcdefgh')
    const queues = ['abcdefgh', 'acdefgh', 'abxycdefgh', 'bcdefgah', 'habcdefg']
    queues.concat('').forEach((keys) => {
      const shared = { number: 1, version: 5, entries: before }
      const edit = {
        number: 1,
        base: 5,
        version: 6,
        splices: splices(before, entries(keys)),
      }
      expect(applyEdit(shared, edit)).toEqual({
        number: 1,
        version: 6,
        entries: entries(keys),
      })
    })
  })

  it('sends only the song that was moved', () => {
    const changes = splices(entries('abcdefgh'), entries('bcdefgah'))
    expect(changes.flatMap((s) => s.insert || [])).toEqual([entry('a')])
  })

  it('sends a long queue whole once it is in another order', () => {
    const before = Array.from({ length: 1000 }, (_, i) => entry(`${i}`))
    expect(splices(before, [...before].reverse())).toBeNull()
  })

  it('refuses an edit that was made on another queue', () => {
    const shared = { number: 2, version: 5, entries: entries('ab') }
    const edit = { number: 2, base: 5, version: 6, splices: [] }
    expect(applyEdit(shared, edit)).not.toBeNull()
    expect(applyEdit(shared, { ...edit, number: 1 })).toBeNull()
    expect(applyEdit(shared, { ...edit, base: 4 })).toBeNull()
    expect(applyEdit(null, edit)).toBeNull()
  })

  it('takes the nearest copy of a song whose key is not known yet', () => {
    const queue = ['a', 'b', 'a', 'c'].map((id, i) => ({ key: `k${i}`, id }))
    expect(placeIn(queue, { entry: 'k0', songId: 'a', index: 2 })).toBe(0)
    expect(placeIn(queue, { entry: 'new', songId: 'a', index: 3 })).toBe(2)
    expect(placeIn(queue, { entry: 'new', songId: 'z' })).toBe(-1)
  })
})
