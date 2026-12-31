const DAY = 86400

const utcDay = (t) => {
  const d = new Date(t * 1000)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

const starts = {
  day: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()),
  month: (d) => new Date(d.getFullYear(), d.getMonth(), 1),
  year: (d) => new Date(d.getFullYear(), 0, 1),
}

const next = {
  day: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1),
  month: (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1),
  year: (d) => new Date(d.getFullYear() + 1, 0, 1),
}

const pickUnit = (first, last) => {
  const days = (last - first) / 1000 / DAY
  if (days <= 62) return 'day'
  return days <= 366 * 4 ? 'month' : 'year'
}

// Sums rows into days, months or years, whichever suits their span. Periods without rows are kept, as zeros.
const byPeriod = (rows, dateOf, fields, now) => {
  if (rows.length === 0) return { unit: 'month', periods: [] }
  const first = dateOf(rows[0])
  const last = new Date(Math.max(now, dateOf(rows[rows.length - 1])))
  const unit = pickUnit(first, last)
  const periods = []
  const index = new Map()
  for (let d = starts[unit](first); d <= last; d = next[unit](d)) {
    const period = { date: d }
    fields.forEach((f) => (period[f] = 0))
    index.set(d.getTime(), period)
    periods.push(period)
  }
  rows.forEach((row) => {
    const period = index.get(starts[unit](dateOf(row)).getTime())
    fields.forEach((f) => (period[f] += row[f]))
  })
  return { unit, periods }
}

export const growth = (added, now = new Date()) => {
  const res = byPeriod(added, (r) => utcDay(r.day), ['songs', 'size'], now)
  let total = 0
  res.periods.forEach((p) => (p.total = total += p.songs))
  return res
}

export const playsOverTime = (history, now = new Date()) =>
  byPeriod(history, (r) => new Date(r.at * 1000), ['plays'], now)

// Plays by weekday, starting on Monday, and hour, in the browser's time zone.
export const weekHours = (history) => {
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0))
  history.forEach(({ at, plays }) => {
    const d = new Date(at * 1000)
    grid[(d.getDay() + 6) % 7][d.getHours()] += plays
  })
  return grid
}

// Keeps the first rows and sums the rest into one.
export const foldRest = (rows, max, name) => {
  if (rows.length <= max) return rows
  const rest = rows.slice(max - 1)
  const sum = (field) => rest.reduce((acc, r) => acc + r[field], 0)
  return [
    ...rows.slice(0, max - 1),
    { name, songs: sum('songs'), size: sum('size') },
  ]
}

// Adds the decades or lengths no song has, so the axis has no gaps.
export const fillGroups = (groups, step, from, to) => {
  if (groups.length === 0) return []
  const songs = new Map(groups.map((g) => [Number(g.name), g.songs]))
  const names = [...songs.keys()]
  const res = []
  const last = to ?? Math.max(...names)
  for (let n = from ?? Math.min(...names); n <= last; n += step) {
    res.push({ value: n, songs: songs.get(n) || 0 })
  }
  return res
}

export const ticks = (max) => {
  if (max <= 0) return [0, 1]
  const raw = max / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw),
  )
  const res = [0]
  while (res[res.length - 1] < max) res.push(res[res.length - 1] + step)
  return res
}
