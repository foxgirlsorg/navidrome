import {
  deviceName,
  jumpTarget,
  positionNow,
  queueWindow,
  remoteDevice,
  transferAction,
  QUEUE_LIMIT,
} from './logic'

describe('connect logic', () => {
  it('names a device from its user agent', () => {
    expect(
      deviceName('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36'),
    ).toBe('Chrome on Windows')
  })

  it('advances the position only while playing, up to the duration', () => {
    const state = { position: 10, duration: 60, playing: true }
    expect(positionNow(state, 1000, 5000, 7000)).toBe(13)
    expect(positionNow({ ...state, playing: false }, 1000, 5000, 7000)).toBe(10)
    expect(positionNow(state, 0, 0, 1e6)).toBe(60)
  })

  it('keeps the current song in a cut queue and skips radios', () => {
    const queue = Array.from({ length: 700 }, (_, i) => ({
      uuid: `u${i}`,
      trackId: `t${i}`,
      isRadio: i === 0,
    }))
    const cut = queueWindow(queue, 'u650')
    expect(cut.queue).toHaveLength(QUEUE_LIMIT)
    expect(cut.queue[cut.index]).toBe('t650')
    expect(cut.queue).not.toContain('t0')
  })

  it('finds a jumped-to song past radios and the window offset', () => {
    const queue = Array.from({ length: 700 }, (_, i) => ({
      uuid: `u${i}`,
      trackId: `t${i}`,
      isRadio: i === 0,
    }))
    const cut = queueWindow(queue, 'u650')
    const at = jumpTarget(queue, 'u650', cut.index, cut.queue[cut.index])
    expect(at).toBe(650)
  })

  it('jumps to the nearest copy of a song when the queue changed', () => {
    const queue = ['a', 'b', 'c', 'a', 'd'].map((trackId, i) => ({
      uuid: `u${i}`,
      trackId,
    }))
    expect(jumpTarget(queue, 'u0', 3, 'a')).toBe(3)
    expect(jumpTarget(queue, 'u0', 4, 'a')).toBe(3)
    expect(jumpTarget(queue, 'u0', 1, 'a')).toBe(0)
    expect(jumpTarget(queue, 'u0', undefined, 'c')).toBe(2)
    expect(jumpTarget(queue, 'u0', 1, 'gone')).toBe(-1)
  })

  it('takes the shuffle setting of a transfer, else keeps its own', () => {
    const songs = { a: { id: 'a' }, b: { id: 'b' } }
    const command = { queue: ['b', 'a'], index: 1 }
    const load = (shuffle, own) =>
      transferAction(songs, { ...command, shuffle }, own)
    expect(load(true, false).id).toBe('a')
    expect(load(true, false).unshuffled).toEqual(['b', 'a'])
    expect(load(false, true).unshuffled).toBeUndefined()
    expect(load(undefined, true).unshuffled).toEqual(['b', 'a'])
    expect(load(undefined, false).unshuffled).toBeUndefined()
  })

  it('shows the playing device only while this one is quiet', () => {
    const devices = [
      { id: 'me', state: { songId: 'a', playing: true } },
      { id: 'idle', state: { songId: 'b', playing: false } },
      { id: 'tv', state: { songId: 'c', playing: true } },
    ]
    expect(remoteDevice(devices, 'me', null, false).id).toBe('tv')
    expect(remoteDevice(devices, 'me', 'idle', false).id).toBe('idle')
    expect(remoteDevice(devices, 'me', 'idle', true)).toBeUndefined()
  })
})
