import { SHARED_LIMIT, queueOf } from './shared'

export const QUEUE_LIMIT = 500
const QUEUE_PAST = 50
const SHARED_PAST = 1000

export const deviceName = (ua) => {
  const browser =
    [
      [/Edg/, 'Edge'],
      [/OPR/, 'Opera'],
      [/Firefox|FxiOS/, 'Firefox'],
      [/Chrome|CriOS/, 'Chrome'],
      [/Safari/, 'Safari'],
    ].find(([re]) => re.test(ua))?.[1] || 'Browser'
  const os = [
    [/Android/, 'Android'],
    [/iPhone|iPad|iPod/, 'iOS'],
    [/Windows/, 'Windows'],
    [/Mac OS/, 'macOS'],
    [/Linux/, 'Linux'],
  ].find(([re]) => re.test(ua))?.[1]
  return os ? `${browser} on ${os}` : browser
}

// Whether a device plays, or only waits for data.
export const isOn = (state) => !!state?.playing || !!state?.held

// What a press of shuffle asks of a device: on, smart where it offers that, and off again.
export const nextShuffle = ({ shuffle, smart }) => {
  const offered = smart !== undefined
  const on = !shuffle || (offered && !smart)
  return {
    action: 'shuffle',
    shuffle: on,
    ...(offered && { smart: !!shuffle && on }),
  }
}

// Where a reported position is now. `age` is how old the report was on arrival.
export const positionNow = (state, age, receivedAt, now) => {
  if (!state) return 0
  const elapsed = state.playing ? (age + now - receivedAt) / 1000 : 0
  const position = state.position + elapsed
  return state.duration ? Math.min(position, state.duration) : position
}

export const windowStart = (size, at, limit = QUEUE_LIMIT, past = QUEUE_PAST) =>
  Math.max(0, Math.min(at - past, size - limit))

// The songs another device is told about, and where that window starts.
const songWindow = (queue, uuid, whole) => {
  const songs = queue.filter((item) => !item.isRadio)
  const at = Math.max(
    0,
    songs.findIndex((item) => item.uuid === uuid),
  )
  const from = whole
    ? windowStart(songs.length, at, SHARED_LIMIT, SHARED_PAST)
    : windowStart(songs.length, at)
  return { songs, at, from }
}

const keyOf = (item) => item.key || item.uuid

// The whole queue as the server keeps it. A song played next is an ordinary one once it played.
export const sharedQueue = (queue, uuid) => {
  const { songs, at, from } = songWindow(queue, uuid, true)
  return {
    entries: songs.slice(from, from + SHARED_LIMIT).map((item, i) => {
      const tag = item.tag === 'next' && from + i <= at ? '' : item.tag
      return {
        key: keyOf(item),
        id: item.trackId,
        order: item.position ?? from + i,
        ...(tag && { tag }),
      }
    }),
    index: at - from,
  }
}

// The queue to hand to another device, cut around the current song.
export const queueWindow = (queue, uuid) => {
  const { songs, at, from } = songWindow(queue, uuid)
  return {
    queue: songs.slice(from, from + QUEUE_LIMIT).map((item) => item.trackId),
    index: at - from,
  }
}

// The queue position a "jump" means. `reported` is the current uuid of the window last reported.
// The queue may have changed since, so the nearest entry with the song wins.
export const jumpTarget = (queue, reported, index = 0, songId) => {
  const { songs, from } = songWindow(queue, reported)
  const wanted = from + index
  let best
  songs.forEach((item, i) => {
    if (item.trackId !== songId) return
    if (best === undefined || Math.abs(i - wanted) < Math.abs(best - wanted)) {
      best = i
    }
  })
  return best === undefined ? -1 : queue.indexOf(songs[best])
}

// The queue position of the song that a command from another device is about.
export const commandTarget = (queue, reported, { entry, index, songId }) =>
  entry
    ? queue.findIndex((item) => keyOf(item) === entry)
    : jumpTarget(queue, reported, index, songId)

// The place in the whole queue that `to` in the window last reported means.
export const moveTarget = (queue, reported, to = 0, whole = false) => {
  const { songs, from } = songWindow(queue, reported, whole)
  const at = Math.max(0, Math.min(from + to, songs.length - 1))
  return songs.length ? queue.indexOf(songs[at]) : -1
}

// The queue that a transfer brings, whole or as the ids of version 1.
export const handedQueue = ({ entries, entry, queue, index = 0 }) => {
  if (!entries?.length) {
    return { entries: (queue || []).map((id, order) => ({ id, order })), index }
  }
  const at = entries.findIndex((e) => e.key === entry)
  return { entries, index: at < 0 ? index : at }
}

// A transfer as the target understands it: version 1 only takes the ids around the current song.
export const handOver = ({ entries, index, source, ...rest }, protocol) => {
  const command = { action: 'transfer', ...rest }
  if (!entries) return { ...command, index }
  if (protocol >= 2) {
    return { ...command, entries, entry: entries[index].key, index, source }
  }
  const from = windowStart(entries.length, index)
  return {
    ...command,
    queue: entries.slice(from, from + QUEUE_LIMIT).map((e) => e.id),
    index: index - from,
  }
}

// What another device plays, to go on with it elsewhere.
export const playbackOf = (connect, device, now) => {
  const { state, age } = device
  const whole = queueOf(connect, device)
  return {
    ...(whole
      ? { entries: whole.entries, index: whole.at, source: whole.source }
      : { queue: state.queue, index: state.index || 0 }),
    songId: state.songId,
    shuffle: state.shuffle,
    smart: state.smart,
    repeat: state.repeat,
    playing: isOn(state),
    position: positionNow(state, age, connect.receivedAt, now),
  }
}

// The part of another device's queue to show. `from` is where it starts in the whole one.
export const shownQueue = (connect, device) => {
  const whole = queueOf(connect, device)
  if (!whole) {
    return { queue: device.state?.queue || [], index: device.state?.index || 0 }
  }
  const from = windowStart(whole.entries.length, whole.at)
  const part = whole.entries.slice(from, from + QUEUE_LIMIT)
  return {
    queue: part.map((e) => e.id),
    keys: part.map((e) => e.key),
    index: whole.at - from,
    from,
  }
}

// The session that the shown device follows, whose host is then the one to control.
export const followedSession = ({ session, accountSession }, remote) =>
  !session &&
  remote &&
  accountSession &&
  !accountSession.isHost &&
  accountSession.deviceId === remote.id
    ? accountSession
    : null

// Whose queue a song added here goes to: null for this device's own, else where to send it and
// whether that takes changes.
export const queueTarget = (connect, me) => {
  const { session, devices, shown, barVisible } = connect
  if (session && !session.isHost) {
    return {
      target: 'session',
      allowed: !!session.guestQueue && !!session.state?.edit,
    }
  }
  const remote =
    barVisible && shown !== me && devices.find((d) => d.id === shown)
  if (!remote) return null
  const followed = followedSession(connect, remote)
  if (followed) {
    return {
      target: 'session',
      allowed: !!followed.guestQueue && !!followed.state?.edit,
    }
  }
  return { target: remote.id, allowed: !!remote.state?.edit }
}

// The other device to show controls for: the chosen one, else the main one, else whichever plays.
export const remoteDevice = (devices, me, chosen, localPlaying, main) => {
  if (localPlaying) return undefined
  const others = devices.filter((d) => d.id !== me && d.state?.songId)
  return (
    others.find((d) => d.id === chosen) ||
    others.find((d) => d.id === main) ||
    others.find((d) => isOn(d.state))
  )
}
