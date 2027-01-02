import { useEffect } from 'react'
import { useSelector, useStore } from 'react-redux'
import { goOn } from '../actions'
import { isBlocked } from '../blocked/logic'
import { processSongsForPlayback } from '../common/playbackActions'
import subsonic from '../subsonic'
import { repeatOf } from './modes'

// More songs come when this many are left, and none of the latest `APART` is repeated.
const LEFT = 10
const MORE = 20
const APART = 50

// What is not in the queue yet, also not as the same song from another album.
const fresh = (found, queue) => {
  const nameOf = (title, artist) => `${title}\n${artist}`.toLowerCase()
  const ids = new Set(queue.map((i) => i.trackId))
  const names = new Set(queue.map((i) => nameOf(i.name, i.singer)))
  return found.filter(({ id, title, artist }) => {
    const name = nameOf(title, artist)
    if (ids.has(id) || names.has(name)) return false
    ids.add(id)
    names.add(name)
    return true
  })
}

// What the queue goes on with: new songs, or else what was there long ago.
export const further = (found, queue) => {
  const songs = fresh(found, queue)
  const again = songs.length ? songs : fresh(found, queue.slice(-APART))
  return again.slice(0, MORE)
}

export const runsLow = ({ queue, current, mode, endless }) => {
  const at = queue.findIndex((item) => item.uuid === current?.uuid)
  return (
    !!endless &&
    at >= 0 &&
    !current.isRadio &&
    repeatOf(mode) === 'off' &&
    queue.length - 1 - at <= LEFT
  )
}

const answer = ({ json }) => {
  const body = json['subsonic-response']
  if (body.status !== 'ok') throw new Error(body.error?.message)
  return body
}

// By their sound where the server can compare it, else whatever it calls similar.
const similar = async (id) => {
  try {
    const { sonicMatch } = answer(await subsonic.getSonicSimilarTracks(id))
    if (sonicMatch?.length) return sonicMatch.map((match) => match.entry)
  } catch {
    // The server has no such plugin.
  }
  return answer(await subsonic.getSimilarSongs2(id)).similarSongs2?.song || []
}

// Some of the last songs, in any order, each to lead on if the one before brings nothing new.
const seedsOf = (queue) => {
  const last = queue.filter((item) => !item.isRadio).slice(-LEFT)
  const seeds = []
  while (seeds.length < 3 && last.length) {
    const [item] = last.splice(Math.floor(Math.random() * last.length), 1)
    seeds.push(item.trackId)
  }
  return seeds
}

// Keeps the queue of this browser going while the user wants that.
export const useEndless = (enabled) => {
  const store = useStore()
  const uuid = useSelector((s) => s.player.current?.uuid)
  const low = useSelector((s) => runsLow(s.player))
  // In another's session the host says what follows.
  const guest = useSelector(
    ({ connect }) => !!connect?.session && !connect.session.isHost,
  )
  const due = enabled && low && !guest
  useEffect(() => {
    if (!due) return
    let stale = false
    const find = async () => {
      const { blocked, player } = store.getState()
      const found = []
      for (const id of seedsOf(player.queue)) {
        const songs = await similar(id)
        if (stale) return
        found.push(...songs.filter((song) => !isBlocked(song, blocked?.ids)))
        if (fresh(found, player.queue).length) break
      }
      const more = further(found, store.getState().player.queue)
      const { songData } = processSongsForPlayback(more)
      if (more.length) store.dispatch(goOn(songData))
    }
    find().catch(() => {}) // The next song tries again.
    return () => {
      stale = true
    }
  }, [due, store, uuid])
}
