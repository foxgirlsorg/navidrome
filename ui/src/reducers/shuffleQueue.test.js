import { afterEach, describe, expect, it, vi } from 'vitest'
import { playerReducer } from './playerReducer'
import { setLayoutPreference } from '../layout/layoutPreference'
import {
  addTracks,
  currentPlaying,
  fillSongs,
  goOn,
  loadQueue,
  playNext,
  playTracks,
  setEndless,
  setShuffle,
  shuffleTracks,
  syncQueue,
} from '../actions'

const songs = (...ids) =>
  Object.fromEntries(ids.map((id) => [id, { id, title: id, artist: 'x' }]))
const ids = (state) => state.queue.map((i) => i.trackId)
const album = ['a', 'b', 'c', 'd', 'e', 'f']
const run = (state, ...actions) => actions.reduce(playerReducer, state)
// Plays the track at `at`, as the player reports it.
const started = (state, at) =>
  run(state, currentPlaying({ ...state.queue[at], volume: 1 }))
const playing = (at) =>
  started(run(undefined, playTracks(songs(...album), album, album[at])), at)

describe('shuffle', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('plays every other song once, after the current one', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const state = run(playing(2), setShuffle(true))

    expect(ids(state)[0]).toBe('c')
    expect(ids(state)).not.toEqual(['c', 'a', 'b', 'd', 'e', 'f'])
    expect([...ids(state)].sort()).toEqual(album)
    expect(state.shuffled).toBe(true)
  })

  it('keeps the identity of the current song and asks for no track switch', () => {
    const before = playing(2)
    const state = run(before, setShuffle(true))

    expect(state.queue[0].uuid).toBe(before.current.uuid)
    expect(state.playIndex).toBeUndefined()
    expect(state.savedPlayIndex).toBe(0)
  })

  it('puts the queue back in order when turned off', () => {
    const state = run(playing(2), setShuffle(true), setShuffle(false))

    expect(ids(state)).toEqual(album)
    expect(state.savedPlayIndex).toBe(2)
    expect(state.queue[0]).not.toHaveProperty('position')
  })

  it('puts songs played next and added while on where they belong', () => {
    const state = run(
      playing(2),
      setShuffle(true),
      playNext(songs('n1', 'n2')),
      playNext(songs('n0')),
      addTracks(songs('z')),
    )
    expect(ids(state).slice(0, 4)).toEqual(['c', 'n0', 'n1', 'n2'])
    expect(ids(state).at(-1)).toBe('z')
    expect(ids(run(state, setShuffle(false)))).toEqual([
      'a',
      'b',
      'c',
      'n0',
      'n1',
      'n2',
      'd',
      'e',
      'f',
      'z',
    ])
  })

  it('starts a new album with the picked song and shuffles the rest', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const state = run(
      playing(0),
      setShuffle(true),
      playTracks(songs('1x', '2x', '3x', '4x'), undefined, '3x'),
    )
    expect(state.playIndex).toBe(0)
    expect(ids(state)[0]).toBe('3x')
    expect(ids(state)).toEqual(['3x', '2x', '4x', '1x'])
    expect(ids(run(state, setShuffle(false)))).toEqual(['1x', '2x', '3x', '4x'])
  })

  it('keeps the order of a queue handed over by another device', () => {
    const state = run(playing(0), setShuffle(true), {
      ...playTracks(songs('q', 'p', 'o'), ['q', 'p', 'o'], 'p'),
      keepAll: true,
    })
    expect(ids(state)).toEqual(['q', 'p', 'o'])
    expect(state.shuffled).toBe(false)
  })

  it('turns on with "shuffle" on an album, and can go back to its order', () => {
    const state = run(undefined, shuffleTracks(songs(...album)))
    expect(state.shuffled).toBe(true)
    expect(ids(run(state, setShuffle(false)))).toEqual(album)
  })

  it('moves a pending track switch along with its song', () => {
    const state = run(
      playing(0),
      playTracks(songs('1x', '2x', '3x'), undefined, '2x'),
      setShuffle(true),
    )
    expect(ids(state)[0]).toBe('2x')
    expect(state.playIndex).toBe(0)
  })

  it('does not start a queue restored at startup', () => {
    const { queue } = playing(3)
    const state = run(
      { queue, savedPlayIndex: 3, playIndex: 3, autoPlay: false, current: {} },
      setShuffle(true),
    )
    expect(ids(state)[0]).toBe('d')
    expect(state.playIndex).toBeUndefined()
  })

  it('leaves the old queue array alone when adding songs', () => {
    const before = playing(0)
    run(before, addTracks(songs('z')))
    expect(before.queue).toHaveLength(6)
  })

  it('stays on when the player syncs its queue', () => {
    const on = run(playing(1), setShuffle(true))
    const state = run(on, syncQueue({}, on.queue), setShuffle(false))
    expect(ids(state)).toEqual(album)
  })

  it('is not left on in the classic layout, which cannot turn it off', () => {
    setLayoutPreference('classic')
    const state = run(undefined, shuffleTracks(songs(...album)))
    expect(state.shuffled).toBe(false)
  })
})

describe('endless queue', () => {
  const endless = (at) =>
    run(playing(at), setEndless(true), goOn(songs('x', 'y')))

  it('keeps what was added behind the songs of the user', () => {
    const state = run(endless(0), setShuffle(true))
    expect(ids(state).slice(-2)).toEqual(['x', 'y'])

    const more = run(state, addTracks(songs('g')))
    expect(ids(more).slice(-3)).toEqual(['g', 'x', 'y'])
    expect(ids(run(more, setShuffle(false)))).toEqual([...album, 'g', 'x', 'y'])
  })

  it('adds songs after the current one even if that was added itself', () => {
    const state = started(endless(5), 6)
    expect(ids(run(state, addTracks(songs('g')))).slice(-3)).toEqual([
      'x',
      'g',
      'y',
    ])
  })

  it('drops only what is still to come when it is turned off', () => {
    const state = run(started(endless(5), 6), setEndless(false))
    expect(ids(state)).toEqual([...album, 'x'])
    expect(state.queue[state.savedPlayIndex].trackId).toBe('x')
    expect(state.endless).toBe(false)
  })
})

describe('queue from another device', () => {
  afterEach(() => localStorage.clear())

  const entries = [
    { id: 'b', key: '1', order: 1 },
    { id: 'a', key: '2', order: 0 },
    { id: 's', key: '3', order: 0.5, tag: 'smart' },
    { id: 'gone', key: '4', order: 2 },
    { id: 'a', key: '5', order: 3 },
    { id: 'e', key: '6', order: 4, tag: 'endless' },
  ]
  const known = { ...songs('a', 'b', 's', 'e'), gone: null }
  const load = (songs, index = 1) =>
    run(undefined, loadQueue({ entries, index, songs, shuffled: true }))

  it('keeps every copy of a song, its key and the order before shuffling', () => {
    const state = load(known)
    expect(state.queue.map((i) => i.key)).toEqual(['1', '2', '3', '5', '6'])
    expect(state.playIndex).toBe(1)
  })

  it('drops the songs of smart shuffle with it, but not those of an endless queue', () => {
    const state = run(started(load(known), 1), setShuffle(false))
    expect(ids(state)).toEqual(['a', 'b', 'a', 'e'])
  })

  it('fills in songs without a new identity for any of them', () => {
    const before = started(load(songs('a')), 1)
    const state = run(before, fillSongs(known))
    const uuids = before.queue
      .filter((i) => i.trackId !== 'gone')
      .map((i) => i.uuid)
    expect(state.queue.map((i) => i.uuid)).toEqual(uuids)
    expect(state.queue.map((i) => i.name)).toEqual(['b', 'a', 's', 'a', 'e'])
    expect(state.queue.some((i) => i.bare)).toBe(false)
    expect(state.savedPlayIndex).toBe(1)
  })
})
