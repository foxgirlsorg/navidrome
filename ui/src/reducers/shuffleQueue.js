// A shuffled queue is really in the order it plays. Each item keeps its `position`, the place it had
// before, so turning shuffle off puts the queue back.

const isShuffled = (queue) => queue.some((item) => item.position !== undefined)

// The item at `first` stays in front, as it is the one playing.
export const shuffleQueue = (queue, first = -1) => {
  const items = queue.map((item, i) => ({
    ...item,
    position: item.position ?? i,
  }))
  const head = first >= 0 ? items.splice(first, 1) : []
  // What only keeps the queue going stays behind the user's own songs.
  const own = items.filter((item) => item.tag !== 'endless')
  const more = items.filter((item) => item.tag === 'endless')
  for (let i = own.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[own[i], own[j]] = [own[j], own[i]]
  }
  return [...head, ...own, ...more]
}

export const unshuffleQueue = (queue) =>
  [...queue]
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity) || 0)
    .map(({ position, ...item }) => item)

// Songs that the user adds go before those that only keep the queue going and are still to come
// after the one at `current`.
export const endOf = (queue, current = -1) => {
  let end = queue.length
  while (end > current + 1 && queue[end - 1].tag === 'endless') end--
  return end
}

export const addAtEnd = (queue, tracks, end = queue.length) => {
  const before = queue.slice(0, end)
  const after = queue.slice(end)
  if (!isShuffled(queue)) return [...before, ...tracks, ...after]
  const last = before.reduce((max, i) => Math.max(max, i.position ?? 0), 0)
  const next = Math.min(...after.map((i) => i.position ?? Infinity))
  const to = next > last && next < Infinity ? next : last + tracks.length + 1
  const step = (to - last) / (tracks.length + 1)
  return [
    ...before,
    ...tracks.map((item, i) => ({ ...item, position: last + step * (i + 1) })),
    ...after,
  ]
}

// Songs played next also stay behind the current one when shuffle is turned off.
export const addAfter = (queue, at, tracks) => {
  let added = tracks
  if (isShuffled(queue)) {
    const from = queue[at].position ?? 0
    const to = queue.reduce(
      (min, { position }) => (position > from ? Math.min(min, position) : min),
      from + 1,
    )
    const step = (to - from) / (tracks.length + 1)
    added = tracks.map((item, i) => ({
      ...item,
      position: from + step * (i + 1),
    }))
  }
  return [...queue.slice(0, at + 1), ...added, ...queue.slice(at + 1)]
}
