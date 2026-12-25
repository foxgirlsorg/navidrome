import {
  deviceName,
  positionNow,
  queueWindow,
  remoteDevice,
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
