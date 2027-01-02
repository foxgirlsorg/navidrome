import { v4 as uuidv4 } from 'uuid'
import subsonic from '../subsonic'
import { decisionService } from '../transcode'
import {
  PLAYER_ADD_TRACKS,
  PLAYER_CLEAR_QUEUE,
  PLAYER_CURRENT,
  PLAYER_FILL_SONGS,
  PLAYER_GO_ON,
  PLAYER_LOAD_QUEUE,
  PLAYER_PLAY_NEXT,
  PLAYER_PLAY_TRACKS,
  PLAYER_SET_ENDLESS,
  PLAYER_SET_TRACK,
  PLAYER_SET_VOLUME,
  PLAYER_SYNC_QUEUE,
  PLAYER_SET_MODE,
  PLAYER_SET_SHUFFLE,
  PLAYER_REFRESH_QUEUE,
  PLAYER_RENEW_CREDENTIALS,
} from '../actions'
import config from '../config'
import { getLayoutPreference } from '../layout/layoutPreference'
import {
  addAtEnd,
  addAfter,
  endOf,
  shuffleQueue,
  unshuffleQueue,
} from './shuffleQueue'

const initialState = {
  queue: [],
  current: {},
  clear: false,
  volume: config.defaultUIVolume / 100,
  savedPlayIndex: 0,
}

const pad = (value) => {
  const str = value.toString()
  if (str.length === 1) {
    return `0${str}`
  } else {
    return str
  }
}

const makeMusicSrc = (trackId) =>
  decisionService.getProfile()
    ? () =>
        decisionService
          .resolveStreamUrl(trackId)
          .catch(() => subsonic.streamUrl(trackId))
    : subsonic.streamUrl(trackId)

const mapToAudioLists = (item) => {
  // If item comes from a playlist, trackId is mediaFileId
  const trackId = item.mediaFileId || item.id

  if (item.isRadio) {
    return {
      trackId,
      uuid: uuidv4(),
      name: item.name,
      song: item,
      musicSrc: item.streamUrl,
      cover: item.cover,
      isRadio: true,
    }
  }

  const { lyrics } = item
  let lyricText = ''

  if (lyrics) {
    const structured = JSON.parse(lyrics)
    for (const structuredLyric of structured) {
      if (structuredLyric.synced) {
        for (const line of structuredLyric.line) {
          let time = Math.floor(line.start / 10)
          const ms = time % 100
          time = Math.floor(time / 100)
          const sec = time % 60
          time = Math.floor(time / 60)
          const min = time % 60

          ms.toString()
          lyricText += `[${pad(min)}:${pad(sec)}.${pad(ms)}] ${line.value}\n`
        }
      }
    }
  }

  return {
    trackId,
    uuid: uuidv4(),
    song: item,
    name: item.title,
    lyric: lyricText,
    singer: item.artist,
    duration: item.duration,
    musicSrc: makeMusicSrc(trackId),
    cover: subsonic.getCoverArtUrl(
      {
        id: trackId,
        updatedAt: item.updatedAt,
        album: item.album,
      },
      300,
    ),
  }
}

const reduceClearQueue = (state) => ({
  ...initialState,
  mode: state.mode,
  shuffled: state.shuffled,
  endless: state.endless,
  clear: true,
})

// The classic layout has no control to turn a shuffled queue back.
const canShuffleQueue = () => getLayoutPreference() !== 'classic'

const reducePlayTracks = (state, { data, id, picked, keepAll, unshuffled }) => {
  let playIndex = 0
  let queue = Object.keys(data).map((key, idx) => {
    if (key === id) {
      playIndex = idx
    }
    return mapToAudioLists(data[key])
  })
  let shuffled = false
  if (canShuffleQueue() && unshuffled) {
    // Already in random order: only remember where each song came from.
    const position = new Map(unshuffled.map((key, i) => [key, i]))
    queue = Object.keys(data).map((key, i) => ({
      ...queue[i],
      position: position.get(key),
    }))
    shuffled = true
  } else if (canShuffleQueue() && state.shuffled && !keepAll) {
    queue = shuffleQueue(queue, picked ? playIndex : -1)
    playIndex = 0
    shuffled = true
  }
  return {
    ...state,
    shuffled,
    queue,
    source: undefined,
    playIndex,
    clear: true,
    autoPlay: true,
  }
}

// A queue from another device can be long, so songs not read yet are `bare` until they are filled in.
const bareItem = (id) => ({
  ...mapToAudioLists({ id }),
  cover: subsonic.getCoverArtUrl({ id, album: true }, 300),
  bare: true,
})

const reduceLoadQueue = (state, { data }) => {
  const { entries, index, songs, source } = data
  const shuffled = canShuffleQueue() && !!data.shuffled
  const kept = entries.filter(({ id }) => songs[id] !== null)
  return {
    ...state,
    shuffled,
    queue: kept.map(({ id, key, order, tag }) => ({
      ...(songs[id] ? mapToAudioLists(songs[id]) : bareItem(id)),
      key,
      tag,
      ...(shuffled && { position: order }),
    })),
    source,
    playIndex: kept.indexOf(entries[index]),
    clear: true,
    autoPlay: true,
  }
}

const reduceSetTrack = (state, { data }) => {
  return {
    ...state,
    queue: [mapToAudioLists(data)],
    source: undefined,
    playIndex: 0,
    clear: true,
    autoPlay: true,
  }
}

const reduceAddTracks = (state, { data }) => {
  const tracks = Object.keys(data).map((id) => mapToAudioLists(data[id]))
  const playing = state.queue.findIndex(
    (item) => item.uuid === state.current?.uuid,
  )
  const end = endOf(state.queue, Math.max(playing, state.savedPlayIndex ?? 0))
  return {
    ...state,
    queue: addAtEnd(state.queue, tracks, end),
    // The old player itself can only add songs at the end.
    clear: end < state.queue.length,
  }
}

const reduceGoOn = (state, { data }) => {
  const tracks = Object.keys(data).map((id) => ({
    ...mapToAudioLists(data[id]),
    tag: 'endless',
  }))
  return { ...state, queue: addAtEnd(state.queue, tracks), clear: false }
}

const reducePlayNext = (state, { data }) => {
  const newTracks = Object.keys(data).map((id) => ({
    ...mapToAudioLists(data[id]),
    tag: 'next',
  }))
  const at = state.queue.findIndex((item) => item.uuid === state.current?.uuid)

  return {
    ...state,
    queue:
      at < 0
        ? addAtEnd(state.queue, newTracks)
        : addAfter(state.queue, at, newTracks),
    clear: true,
    autoPlay: true,
  }
}

const reduceSetVolume = (state, { data: { volume } }) => {
  return {
    ...state,
    volume,
  }
}

const reduceSyncQueue = (state, { data: { audioInfo, audioLists } }) => {
  // Keep clear and playIndex alive when there is a pending track switch.
  // A switch is pending when playIndex is set AND either:
  //   - playIndex differs from savedPlayIndex, OR
  //   - clear is true (a new queue was loaded, e.g. after clearQueue + playTracks)
  // The clear check handles the edge case where both playIndex and
  // savedPlayIndex are 0 (close player then play a new album from track 1).
  const hasPendingSwitch =
    state.playIndex != null &&
    (state.clear || state.playIndex !== state.savedPlayIndex)
  return {
    ...state,
    queue: audioLists,
    clear: hasPendingSwitch ? state.clear : false,
    playIndex: hasPendingSwitch ? state.playIndex : undefined,
  }
}

const reduceCurrent = (state, { data }) => {
  const current = data.ended ? {} : data
  const savedPlayIndex = state.queue.findIndex(
    (item) => item.uuid === current.uuid,
  )
  // When a track selection is pending (playIndex is set), keep it alive
  // until the music player confirms it actually switched to the requested
  // track. Without this, a premature onAudioPlay callback for the
  // still-playing old track would overwrite the pending selection.
  const pending = state.playIndex != null && savedPlayIndex !== state.playIndex
  return {
    ...state,
    current,
    playIndex: pending ? state.playIndex : undefined,
    clear: pending ? state.clear : false,
    savedPlayIndex: pending ? state.savedPlayIndex : savedPlayIndex,
    volume: data.volume,
  }
}

const withNewIdentity = ({ __PLAYER_KEY__, ...item }) => ({
  ...item,
  uuid: uuidv4(),
})

// A started track keeps its identity, or the player restarts it. Before the first play, only a new
// player (instanceKey) lets go of the old URLs of its loaded track.
const reduceRenewCredentials = (state) => ({
  ...state,
  queue: state.queue.map((item) => ({
    ...item,
    musicSrc: subsonic.withCurrentCredentials(item.musicSrc),
    cover: subsonic.withCurrentCredentials(item.cover),
  })),
  clear: true,
  ...(!state.current?.uuid && { instanceKey: uuidv4(), autoPlay: false }),
})

const reduceMode = (state, { data: { mode } }) => {
  return {
    ...state,
    mode,
  }
}

// Changes the queue around the song at `at`, which plays on.
const rearrange = (state, change) => {
  // A queue restored at startup has a playIndex too, but nobody asked to play it yet.
  const pending = state.playIndex != null && state.autoPlay !== false
  const playing = state.queue.findIndex(
    (item) => item.uuid === state.current?.uuid,
  )
  const at = pending
    ? state.playIndex
    : playing >= 0
      ? playing
      : (state.savedPlayIndex ?? -1)
  const uuid = state.queue[at]?.uuid
  const queue = change(state.queue, at)
  const index = uuid ? queue.findIndex((item) => item.uuid === uuid) : -1
  return {
    ...state,
    queue,
    clear: true,
    playIndex: pending ? index : undefined,
    savedPlayIndex: pending ? state.savedPlayIndex : index,
  }
}

// Leaves out the songs of `tag` that are still to come.
const without = (queue, at, tag) =>
  queue.filter((item, i) => item.tag !== tag || i <= at)

const reduceShuffle = (state, { data: { on } }) => ({
  ...rearrange(state, (queue, at) =>
    // What another device's smart shuffle added leaves with it.
    on ? shuffleQueue(queue, at) : unshuffleQueue(without(queue, at, 'smart')),
  ),
  shuffled: on,
})

const reduceEndless = (state, { data: { on } }) => {
  const drops = !on && state.queue.some((item) => item.tag === 'endless')
  return {
    ...(drops
      ? rearrange(state, (queue, at) => without(queue, at, 'endless'))
      : state),
    endless: on,
  }
}

const reduceFillSongs = (state, { data: songs }) =>
  rearrange(state, (queue, at) =>
    queue
      .filter((i, n) => !i.bare || songs[i.trackId] !== null || n === at)
      .map((item) => {
        if (!item.bare || songs[item.trackId] === undefined) return item
        const { bare, ...known } = item
        const song = songs[item.trackId]
        if (!song) return known
        // The identity and the source stay, or the player restarts the song.
        const same = { uuid: item.uuid, musicSrc: item.musicSrc }
        return { ...known, ...mapToAudioLists(song), ...same }
      }),
  )

export const playerReducer = (previousState = initialState, payload) => {
  const { type } = payload
  switch (type) {
    case PLAYER_CLEAR_QUEUE:
      return reduceClearQueue(previousState)
    case PLAYER_PLAY_TRACKS:
      return reducePlayTracks(previousState, payload)
    case PLAYER_LOAD_QUEUE:
      return reduceLoadQueue(previousState, payload)
    case PLAYER_FILL_SONGS:
      return reduceFillSongs(previousState, payload)
    case PLAYER_SET_ENDLESS:
      return reduceEndless(previousState, payload)
    case PLAYER_GO_ON:
      return reduceGoOn(previousState, payload)
    case PLAYER_SET_TRACK:
      return reduceSetTrack(previousState, payload)
    case PLAYER_ADD_TRACKS:
      return reduceAddTracks(previousState, payload)
    case PLAYER_PLAY_NEXT:
      return reducePlayNext(previousState, payload)
    case PLAYER_SET_VOLUME:
      return reduceSetVolume(previousState, payload)
    case PLAYER_SYNC_QUEUE:
      return reduceSyncQueue(previousState, payload)
    case PLAYER_CURRENT:
      return reduceCurrent(previousState, payload)
    case PLAYER_SET_MODE:
      return reduceMode(previousState, payload)
    case PLAYER_SET_SHUFFLE:
      return reduceShuffle(previousState, payload)
    case PLAYER_RENEW_CREDENTIALS:
      return reduceRenewCredentials(previousState)
    case PLAYER_REFRESH_QUEUE: {
      const resolvedUrls = payload.data || {}
      // Give each track a new identity (new uuid, no __PLAYER_KEY__).
      // Otherwise the music player sees the current track in the new list,
      // keeps the source it loaded at mount (empty after a reload, as the
      // persisted musicSrc function does not survive JSON) and play does
      // nothing. Skip it when a track already started (the refresh came back
      // late), or the player restarts that track from 0.
      const renew = !previousState.current?.uuid
      return {
        ...previousState,
        queue: previousState.queue.map((item) => ({
          ...(renew ? withNewIdentity(item) : item),
          musicSrc: item.isRadio
            ? item.musicSrc
            : subsonic.withCurrentCredentials(resolvedUrls[item.trackId]) ||
              subsonic.streamUrl(item.trackId),
          cover: subsonic.withCurrentCredentials(item.cover),
        })),
        clear: true,
        autoPlay: false,
        playIndex:
          previousState.savedPlayIndex >= 0 ? previousState.savedPlayIndex : 0,
      }
    }
    default:
      return previousState
  }
}
