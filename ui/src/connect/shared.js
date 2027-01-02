// The queue of the main device, which the server keeps whole for the user's other devices.

export const SHARED_LIMIT = 10000
// A bigger insert, if it is also most of the queue, is sent as a whole queue instead.
const EDIT_LIMIT = 200

const same = (a, b) =>
  a.key === b.key &&
  a.id === b.id &&
  a.order === b.order &&
  (a.tag || '') === (b.tag || '')

const sameAll = (a, b) =>
  a.length === b.length && a.every((entry, i) => same(entry, b[i]))

// One song dragged past others would otherwise send all of those again.
const moved = (before, after, head) => {
  const last = before.length - 1
  if (before.length !== after.length || last < 2) return null
  if (same(before[0], after[last])) {
    return sameAll(before.slice(1), after.slice(0, last))
      ? [
          { at: head, remove: 1 },
          { at: head + last, insert: [after[last]] },
        ]
      : null
  }
  if (same(before[last], after[0])) {
    return sameAll(before.slice(0, last), after.slice(1))
      ? [
          { at: head + last, remove: 1 },
          { at: head, insert: [after[0]] },
        ]
      : null
  }
  return null
}

// What turns one queue into the other, or null when it is simpler to send all of it.
export const splices = (before, after) => {
  const shortest = Math.min(before.length, after.length)
  let head = 0
  while (head < shortest && same(before[head], after[head])) head++
  let tail = 0
  while (
    tail < shortest - head &&
    same(before[before.length - 1 - tail], after[after.length - 1 - tail])
  ) {
    tail++
  }
  const removed = before.slice(head, before.length - tail)
  const insert = after.slice(head, after.length - tail)
  if (!removed.length && !insert.length) return []
  const move = moved(removed, insert, head)
  if (move) return move
  if (insert.length > EDIT_LIMIT && insert.length > after.length / 2) {
    return null
  }
  return [{ at: head, remove: removed.length, insert }]
}

// The queue after an edit, or null if the edit was made on another one.
export const applyEdit = (shared, edit) => {
  if (shared?.number !== edit.number || shared.version !== edit.base) {
    return null
  }
  const entries = [...shared.entries]
  for (const { at, remove = 0, insert } of edit.splices) {
    if (at + remove > entries.length) return null
    entries.splice(at, remove, ...(insert || []))
  }
  return { ...shared, version: edit.version, entries }
}

// Where a device is in the shared queue. Its state and the queue can be apart for a moment, and
// then the nearest copy of the song stands for it.
export const placeIn = (entries, { entry, songId, index = 0 }) => {
  const exact = entries.findIndex((e) => e.key === entry)
  if (exact >= 0) return exact
  let best = -1
  entries.forEach((e, i) => {
    if (e.id !== songId) return
    if (best < 0 || Math.abs(i - index) < Math.abs(best - index)) best = i
  })
  return best
}

// Whether the server names a main device and keeps its queue.
export const keepsQueue = (devices, me) =>
  devices.find((d) => d.id === me)?.protocol >= 2

// The shared queue, if it is the one that `device` plays.
export const queueOf = ({ active, shared }, device) => {
  const { state, id } = device
  if (!active || !shared || !state || state.queue?.length) return null
  if (active.deviceId !== id || active.number !== shared.number) return null
  const at = placeIn(shared.entries, state)
  return at < 0 ? null : { entries: shared.entries, at, source: shared.source }
}

// The server refuses a command that was meant for an earlier main device.
export const numbered = ({ active }, target, command) =>
  active?.deviceId === target ? { ...command, number: active.number } : command
