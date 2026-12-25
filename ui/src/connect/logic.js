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

// The queue to hand to another device, cut around the current song.
export const queueWindow = (queue, uuid) => {
  const songs = queue.filter((item) => !item.isRadio)
  const at = Math.max(
    0,
    songs.findIndex((item) => item.uuid === uuid),
  )
  const from = Math.max(0, Math.min(at - 50, songs.length - QUEUE_LIMIT))
  return {
    queue: songs.slice(from, from + QUEUE_LIMIT).map((item) => item.trackId),
    index: at - from,
  }
}

// The other device to show controls for: the chosen one, else whichever plays.
export const remoteDevice = (devices, me, chosen, localPlaying) => {
  if (localPlaying) return undefined
  const others = devices.filter((d) => d.id !== me && d.state?.songId)
  return (
    others.find((d) => d.id === chosen) || others.find((d) => d.state.playing)
  )
}
