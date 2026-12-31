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
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return [...head, ...items]
}

export const unshuffleQueue = (queue) =>
  [...queue]
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity) || 0)
    .map(({ position, ...item }) => item)

export const addAtEnd = (queue, tracks) => {
  if (!isShuffled(queue)) return [...queue, ...tracks]
  const last = queue.reduce((max, i) => Math.max(max, i.position ?? 0), 0)
  return [
    ...queue,
    ...tracks.map((item, i) => ({ ...item, position: last + 1 + i })),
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
