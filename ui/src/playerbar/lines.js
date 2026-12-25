// getLyricsBySongId's structured lyrics as lines; synced ones start in ms.
export const parseLyrics = (all) => {
  if (!all) return null
  const best =
    all.find((l) => l.synced && l.line?.length) ||
    all.find((l) => l.line?.length)
  if (!best) return null
  return {
    synced: !!best.synced,
    lines: best.line.map((l) => ({
      start: best.synced ? (l.start || 0) - (best.offset || 0) : 0,
      text: l.value?.trim() || '♪',
    })),
  }
}

// The line being sung at `ms`, or -1 before the first.
export const activeLine = (lines, ms) => {
  let at = -1
  while (at + 1 < lines.length && lines[at + 1].start <= ms) at++
  return at
}

export const clock = (seconds) => {
  const s = Math.max(0, Math.floor(seconds || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
