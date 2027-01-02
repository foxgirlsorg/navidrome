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

// The other device to show controls for: the chosen one, else whichever plays.
export const remoteDevice = (devices, me, chosen, localPlaying) => {
  if (localPlaying) return undefined
  const others = devices.filter((d) => d.id !== me && d.state?.songId)
  return (
    others.find((d) => d.id === chosen) || others.find((d) => d.state.playing)
  )
}
