import { PLAYER_ADD_TRACKS, PLAYER_PLAY_TRACKS } from '../actions'
import { isBlocked, withoutBlocked } from './logic'

const data = {
  a: { artistId: 'bad' },
  b: { artistId: 'ok' },
  c: { participants: { artist: [{ id: 'ok' }, { id: 'bad' }] } },
}
const play = (extra) => ({
  type: PLAYER_PLAY_TRACKS,
  data,
  id: 'a',
  ...extra,
})

describe('blocked artists', () => {
  it('matches every credit, in either record shape', () => {
    expect(isBlocked(data.c, ['bad'])).toBe(true)
    expect(isBlocked({ albumArtists: [{ id: 'bad' }] }, ['bad'])).toBe(true)
    expect(isBlocked(data.b, ['bad'])).toBe(false)
  })

  it('greys an album only for its album artist, not one track’s guest', () => {
    const compilation = {
      songCount: 12,
      albumArtistId: 'various',
      artistId: 'bad',
      participants: { artist: [{ id: 'bad' }] },
    }
    expect(isBlocked(compilation, ['bad'])).toBe(false)
    expect(isBlocked({ songCount: 2, albumArtistId: 'bad' }, ['bad'])).toBe(
      true,
    )
  })

  it('keeps them out of a queue and starts on a song that is left', () => {
    const result = withoutBlocked(play(), ['bad'])
    expect(Object.keys(result.data)).toEqual(['b'])
    expect(result.id).toBe('b')
  })

  it('still plays the song the user pressed', () => {
    const result = withoutBlocked(play({ picked: 'a' }), ['bad'])
    expect(Object.keys(result.data)).toEqual(['a', 'b'])
    expect(result.id).toBe('a')
  })

  it('leaves alone what was asked for by name, and a copied queue', () => {
    const one = { type: PLAYER_ADD_TRACKS, data: { a: data.a } }
    expect(withoutBlocked(one, ['bad'])).toBe(one)
    const copy = play({ keepAll: true })
    expect(withoutBlocked(copy, ['bad'])).toBe(copy)
  })
})
