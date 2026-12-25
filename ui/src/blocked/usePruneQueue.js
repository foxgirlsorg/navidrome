import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { isBlocked } from './logic'

// Blocking an artist also takes their songs out of the queue already loaded, apart from the one
// playing. `playerRef` is the player that owns the queue.
export const usePruneQueue = (playerRef) => {
  const ids = useSelector((s) => s.blocked?.ids)
  const uuid = useSelector((s) => s.player?.current?.uuid)
  const before = useRef(ids)
  useEffect(() => {
    const previous = before.current
    before.current = ids
    const player = playerRef.current
    // Only artists blocked just now: a queue restored at startup is left as it was.
    if (!previous || !ids || !player) return
    const added = ids.filter((id) => !previous.includes(id))
    if (!added.length) return
    const { audioLists, playId } = player.state
    const kept = audioLists.filter(
      (a) => a.uuid === uuid || !isBlocked(a.song, added),
    )
    if (kept.length === audioLists.length) return
    player.setState({ audioLists: kept }, () =>
      player.props.onAudioListsChange?.(
        playId,
        kept,
        player.getBaseAudioInfo(),
      ),
    )
  }, [ids, uuid, playerRef])
}
