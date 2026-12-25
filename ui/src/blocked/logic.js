import {
  PLAYER_ADD_TRACKS,
  PLAYER_PLAY_NEXT,
  PLAYER_PLAY_TRACKS,
} from '../actions'

// The artists a record is by, across the native and Subsonic record shapes. An album's `artist`
// credits gather every track's, so only its album artists count: a compilation is not one artist's.
const artistIds = (record) => {
  const isAlbum = record.songCount !== undefined
  return [
    !isAlbum && record.artistId,
    record.albumArtistId,
    ...[
      !isAlbum && record.participants?.artist,
      record.participants?.albumartist,
      !isAlbum && record.artists,
      record.albumArtists,
    ].flatMap((list) => (list || []).map((artist) => artist.id)),
  ].filter(Boolean)
}

export const isBlocked = (record, blocked) =>
  !!record &&
  !!blocked?.length &&
  artistIds(record).some((id) => blocked.includes(id))

// Leaves blocked artists out of what is about to be queued. The song the user pressed always stays,
// and so does a selection that has nothing else in it, since it was asked for by name.
export const withoutBlocked = (action, blocked) => {
  const queues = [PLAYER_PLAY_TRACKS, PLAYER_ADD_TRACKS, PLAYER_PLAY_NEXT]
  if (!blocked?.length || action.keepAll || !queues.includes(action.type)) {
    return action
  }
  const kept = Object.entries(action.data).filter(
    ([key, song]) => key === action.picked || !isBlocked(song, blocked),
  )
  if (!kept.length) return action
  const data = Object.fromEntries(kept)
  if (action.type !== PLAYER_PLAY_TRACKS) return { ...action, data }
  return {
    ...action,
    data,
    id: data[action.id] ? action.id : Object.keys(data)[0],
  }
}

export const blockedMiddleware = (store) => (next) => (action) =>
  next(withoutBlocked(action, store.getState().blocked?.ids))
