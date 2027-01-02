import {
  commandTarget,
  deviceName,
  handOver,
  handedQueue,
  jumpTarget,
  moveTarget,
  nextShuffle,
  positionNow,
  queueTarget,
  queueWindow,
  remoteDevice,
  sharedQueue,
  shownQueue,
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

  it('finds where a moved song goes past radios and the window offset', () => {
    const queue = Array.from({ length: 700 }, (_, i) => ({
      uuid: `u${i}`,
      trackId: `t${i}`,
      isRadio: i === 0,
    }))
    const { queue: shown } = queueWindow(queue, 'u300')
    const at = moveTarget(queue, 'u300', 60)
    expect(queue[at].trackId).toBe(shown[60])
    expect(moveTarget(queue, 'u300', 9999)).toBe(699)
  })

  it('sends added songs to the queue that is shown, if it takes them', () => {
    const phone = { id: 'phone', state: { edit: true } }
    const base = { devices: [phone], shown: 'phone', barVisible: true }
    expect(queueTarget({ ...base, barVisible: false }, 'me')).toBeNull()
    expect(queueTarget(base, 'me')).toEqual({ target: 'phone', allowed: true })

    const session = { isHost: false, guestQueue: true, state: { edit: true } }
    expect(queueTarget({ ...base, session }, 'me')).toEqual({
      target: 'session',
      allowed: true,
    })
    const locked = { ...session, guestQueue: false }
    expect(queueTarget({ ...base, session: locked }, 'me').allowed).toBe(false)
    // The phone follows a host, whose queue it is then.
    const accountSession = { ...locked, deviceId: 'phone' }
    expect(queueTarget({ ...base, accountSession }, 'me')).toEqual({
      target: 'session',
      allowed: false,
    })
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

  it('goes round the kinds of shuffle that the device offers', () => {
    const action = 'shuffle'
    const on = { action, shuffle: true, smart: false }
    const smart = { action, shuffle: true, smart: true }
    const off = { action, shuffle: false, smart: false }
    expect(nextShuffle(off)).toEqual(on)
    expect(nextShuffle(on)).toEqual(smart)
    expect(nextShuffle(smart)).toEqual(off)

    expect(nextShuffle({ shuffle: false })).toEqual({ action, shuffle: true })
    expect(nextShuffle({ shuffle: true })).toEqual({ action, shuffle: false })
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
    expect(remoteDevice(devices, 'me', null, false, 'idle').id).toBe('idle')
    const waiting = [{ id: 'tv', state: { songId: 'c', held: true } }]
    expect(remoteDevice(waiting, 'me', null, false).id).toBe('tv')
  })

  const entries = Array.from({ length: 700 }, (_, i) => ({
    key: `k${i}`,
    id: `t${i}`,
    order: i,
  }))

  it('tells the whole queue with its marks and the order before shuffling', () => {
    const queue = [
      { uuid: 'a', trackId: '1', position: 4, tag: 'next' },
      { uuid: 'r', trackId: '2', isRadio: true },
      { uuid: 'b', key: 'phone-b', trackId: '3', position: 0 },
      { uuid: 'c', trackId: '4', position: 0.5, tag: 'next' },
    ]
    expect(sharedQueue(queue, 'b')).toEqual({
      entries: [
        { key: 'a', id: '1', order: 4 },
        { key: 'phone-b', id: '3', order: 0 },
        { key: 'c', id: '4', order: 0.5, tag: 'next' },
      ],
      index: 1,
    })
  })

  it('finds a song by its key before its place', () => {
    const queue = ['a', 'b', 'a'].map((trackId, i) => ({
      uuid: `u${i}`,
      key: `k${i}`,
      trackId,
    }))
    const command = { entry: 'k2', index: 0, songId: 'a' }
    expect(commandTarget(queue, 'u0', command)).toBe(2)
    expect(commandTarget(queue, 'u0', { ...command, entry: '' })).toBe(0)
  })

  it('hands over the whole queue, or a part to a device of version 1', () => {
    const from = { entries, index: 600, playing: true }
    const whole = handOver(from, 2)
    expect(handedQueue(whole)).toEqual({ entries, index: 600 })

    const part = handOver(from, 1)
    expect(part.entries).toBeUndefined()
    expect(part.queue).toHaveLength(QUEUE_LIMIT)
    const taken = handedQueue(part)
    expect(taken.entries[taken.index].id).toBe('t600')
  })

  it('shows the part of the shared queue around the current song', () => {
    const active = { deviceId: 'phone', number: 3 }
    const shared = { number: 3, entries }
    const phone = { id: 'phone', state: { entry: 'k300', songId: 't300' } }
    const shown = shownQueue({ active, shared }, phone)
    expect(shown.queue[shown.index]).toBe('t300')
    expect(shown.keys[0]).toBe(entries[shown.from].key)

    // The queue of an earlier main device is not this one's.
    const old = { ...shared, number: 2 }
    expect(shownQueue({ active, shared: old }, phone).queue).toEqual([])
    // A session has its own list, and there may be no main device at all.
    const session = { state: { queue: ['x'], index: 0 } }
    expect(shownQueue({ active: null, shared }, session).queue).toEqual(['x'])
  })
})
