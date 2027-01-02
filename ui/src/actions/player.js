export const PLAYER_ADD_TRACKS = 'PLAYER_ADD_TRACKS'
export const PLAYER_PLAY_NEXT = 'PLAYER_PLAY_NEXT'
export const PLAYER_SET_TRACK = 'PLAYER_SET_TRACK'
export const PLAYER_SYNC_QUEUE = 'PLAYER_SYNC_QUEUE'
export const PLAYER_CLEAR_QUEUE = 'PLAYER_CLEAR_QUEUE'
export const PLAYER_PLAY_TRACKS = 'PLAYER_PLAY_TRACKS'
export const PLAYER_CURRENT = 'PLAYER_CURRENT'
export const PLAYER_SET_VOLUME = 'PLAYER_SET_VOLUME'
export const PLAYER_SET_MODE = 'PLAYER_SET_MODE'
export const PLAYER_SET_SHUFFLE = 'PLAYER_SET_SHUFFLE'
export const TRANSCODING_SET_PROFILE = 'TRANSCODING_SET_PROFILE'
export const PLAYER_REFRESH_QUEUE = 'PLAYER_REFRESH_QUEUE'
export const PLAYER_RENEW_CREDENTIALS = 'PLAYER_RENEW_CREDENTIALS'
export const PLAYER_LOAD_QUEUE = 'PLAYER_LOAD_QUEUE'
export const PLAYER_FILL_SONGS = 'PLAYER_FILL_SONGS'
export const PLAYER_SET_ENDLESS = 'PLAYER_SET_ENDLESS'
export const PLAYER_GO_ON = 'PLAYER_GO_ON'

export const setTrack = (data) => ({
  type: PLAYER_SET_TRACK,
  data,
})

export const filterSongs = (data, ids) => {
  const filteredData = Object.fromEntries(
    Object.entries(data).filter(([_, song]) => !song.missing),
  )
  return !ids
    ? filteredData
    : Object.fromEntries(
        ids
          .filter((id) => filteredData[id])
          .map((id) => [id, filteredData[id]]),
      )
}

export const addTracks = (data, ids) => {
  const songs = filterSongs(data, ids)
  return {
    type: PLAYER_ADD_TRACKS,
    data: songs,
  }
}

export const playNext = (data, ids) => {
  const songs = filterSongs(data, ids)
  return {
    type: PLAYER_PLAY_NEXT,
    data: songs,
  }
}

export const shuffle = (data) => {
  const ids = Object.keys(data)
  for (let i = ids.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const shuffled = {}
  // The "_" is to force the object key to be a string, so it keeps the order when adding to object
  // or else the keys will always be in the same (numerically) order
  ids.forEach((id) => (shuffled['_' + id] = data[id]))
  return shuffled
}

export const shuffleTracks = (data, ids) => {
  const songs = filterSongs(data, ids)
  const shuffled = shuffle(songs)
  const firstId = Object.keys(shuffled)[0]
  return {
    type: PLAYER_PLAY_TRACKS,
    id: firstId,
    data: shuffled,
    unshuffled: Object.keys(songs).map((id) => '_' + id),
  }
}

export const playTracks = (data, ids, selectedId) => {
  const songs = filterSongs(data, ids)
  return {
    type: PLAYER_PLAY_TRACKS,
    id: selectedId || Object.keys(songs)[0],
    picked: selectedId,
    data: songs,
  }
}

export const syncQueue = (audioInfo, audioLists) => ({
  type: PLAYER_SYNC_QUEUE,
  data: {
    audioInfo,
    audioLists,
  },
})

export const clearQueue = () => ({
  type: PLAYER_CLEAR_QUEUE,
})

export const currentPlaying = (audioInfo) => ({
  type: PLAYER_CURRENT,
  data: audioInfo,
})

export const setVolume = (volume) => ({
  type: PLAYER_SET_VOLUME,
  data: { volume },
})

export const setPlayMode = (mode) => ({
  type: PLAYER_SET_MODE,
  data: { mode },
})

export const setShuffle = (on) => ({
  type: PLAYER_SET_SHUFFLE,
  data: { on },
})

// Whether similar songs follow when the queue comes to its end.
export const setEndless = (on) => ({
  type: PLAYER_SET_ENDLESS,
  data: { on },
})

// Adds the songs that keep an endless queue going.
export const goOn = (songs) => ({ type: PLAYER_GO_ON, data: songs })

export const setTranscodingProfile = (profile) => ({
  type: TRANSCODING_SET_PROFILE,
  data: profile,
})

export const refreshQueue = (resolvedUrls) => ({
  type: PLAYER_REFRESH_QUEUE,
  data: resolvedUrls,
})

// Takes over a queue of `entries` { id, key, order, tag }. `songs` has those read so far by id, with
// null for one that is not available.
export const loadQueue = ({ entries, index, songs, shuffled, source }) => ({
  type: PLAYER_LOAD_QUEUE,
  data: { entries, index, songs, shuffled, source },
})

export const fillSongs = (songs) => ({ type: PLAYER_FILL_SONGS, data: songs })

export const renewQueueCredentials = () => ({
  type: PLAYER_RENEW_CREDENTIALS,
})
