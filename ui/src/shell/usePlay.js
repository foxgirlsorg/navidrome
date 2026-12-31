import { useMemo } from 'react'
import { useDispatch } from 'react-redux'
import { useDataProvider, useNotify } from 'react-admin'
import { playTracks, shuffleTracks } from '../actions'

const byId = (songs) => Object.fromEntries(songs.map((s) => [s.id, s]))

const queries = {
  album: (id) => [
    'song',
    { sort: { field: 'album', order: 'ASC' }, filter: { album_id: id } },
  ],
  playlist: (id) => [
    'playlistTrack',
    { sort: { field: 'id', order: 'ASC' }, filter: { playlist_id: id } },
  ],
}

export const usePlay = () => {
  const dispatch = useDispatch()
  const dataProvider = useDataProvider()
  const notify = useNotify()
  return useMemo(() => {
    const songs = (list, picked) =>
      dispatch(
        playTracks(
          byId(list),
          list.map((s) => s.id),
          picked,
        ),
      )
    const shuffled = (list) =>
      dispatch(
        shuffleTracks(
          byId(list),
          list.map((s) => s.id),
        ),
      )
    // Everything on an album or playlist, in its own order or shuffled.
    const all = (kind, id, shuffle) => {
      const [resource, params] = queries[kind](id)
      return dataProvider
        .getList(resource, { pagination: { page: 1, perPage: 0 }, ...params })
        .then(({ data }) => (shuffle ? shuffled : songs)(data))
        .catch(() => notify('ra.page.error', 'warning'))
    }
    return { songs, shuffled, all }
  }, [dispatch, dataProvider, notify])
}
