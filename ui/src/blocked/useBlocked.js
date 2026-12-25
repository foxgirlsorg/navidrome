import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNotify } from 'react-admin'
import subsonic from '../subsonic'
import { isBlocked } from './logic'
import { setBlocked } from './reducer'

// Tells whether a record is by an artist the user does not want played.
export const useIsBlocked = () => {
  const ids = useSelector((s) => s.blocked?.ids)
  return useCallback((record) => isBlocked(record, ids), [ids])
}

export const useToggleBlocked = (artistId) => {
  const dispatch = useDispatch()
  const notify = useNotify()
  const blocked = useSelector((s) => !!s.blocked?.ids?.includes(artistId))
  const toggle = async () => {
    try {
      const ids = await subsonic.setArtistBlocked(artistId, !blocked)
      dispatch(setBlocked(ids))
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Error changing blocked artists:', e)
      notify('ra.page.error', 'warning')
    }
  }
  return [blocked, toggle]
}

// Loads the list once signed in.
export const useLoadBlocked = (authenticated) => {
  const dispatch = useDispatch()
  useEffect(() => {
    if (!authenticated) return
    subsonic
      .getBlockedArtists()
      .then((ids) => dispatch(setBlocked(ids)))
      .catch((e) => {
        // eslint-disable-next-line no-console
        console.error('Error loading blocked artists:', e)
      })
  }, [authenticated, dispatch])
}
