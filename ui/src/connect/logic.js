import { playTracks } from '../actions/player'

export const QUEUE_LIMIT = 500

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

// Where a reported position is now. `age` is how old the report was on arrival.
export const positionNow = (state, age, receivedAt, now) => {
  if (!state) return 0
  const elapsed = state.playing ? (age + now - receivedAt) / 1000 : 0
  const position = state.position + elapsed
  return state.duration ? Math.min(position, state.duration) : position
}

// The songs another device is told about, and where that window starts.
const songWindow = (queue, uuid) => {
  const songs = queue.filter((item) => !item.isRadio)
  const at = Math.max(
    0,
    songs.findIndex((item) => item.uuid === uuid),
  )
  const from = Math.max(0, Math.min(at - 50, songs.length - QUEUE_LIMIT))
  return { songs, at, from }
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

// The place in the whole queue that `to` in the window last reported means.
export const moveTarget = (queue, reported, to = 0) => {
  const { songs, from } = songWindow(queue, reported)
  const at = Math.max(0, Math.min(from + to, songs.length - 1))
  return songs.length ? queue.indexOf(songs[at]) : -1
}

// Loads a transferred queue in the order given. `shuffled` is this device's setting, kept when
// the sender does not tell its own.
export const transferAction = (songs, { queue, index, shuffle }, shuffled) => {
  const action = {
    ...playTracks(songs, queue, queue[index || 0]),
    keepAll: true,
  }
  if (shuffle ?? shuffled) action.unshuffled = Object.keys(action.data)
  return action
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
  const { session, devices, chosen, barVisible } = connect
  if (session && !session.isHost) {
    return {
      target: 'session',
      allowed: !!session.guestQueue && !!session.state?.edit,
    }
  }
  const remote =
    barVisible && chosen !== me && devices.find((d) => d.id === chosen)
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

// The other device to show controls for: the chosen one, else whichever plays.
export const remoteDevice = (devices, me, chosen, localPlaying) => {
  if (localPlaying) return undefined
  const others = devices.filter((d) => d.id !== me && d.state?.songId)
  return (
    others.find((d) => d.id === chosen) || others.find((d) => d.state.playing)
  )
}
