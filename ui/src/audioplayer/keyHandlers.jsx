import { setShuffle } from '../actions'
import { cycleRepeat } from '../playerbar/modes'
import { toGain, toPosition } from '../playerbar/volume'

const keyHandlers = (audioInstance, playerState, dispatch) => {
  const loops = playerState.mode === 'orderLoop'
  const nextSong = () => {
    const idx = playerState.queue.findIndex(
      (item) => item.uuid === playerState.current.uuid,
    )
    return idx !== null ? playerState.queue[idx + 1] : null
  }

  const prevSong = () => {
    const idx = playerState.queue.findIndex(
      (item) => item.uuid === playerState.current.uuid,
    )
    return idx !== null ? playerState.queue[idx - 1] : null
  }

  return {
    TOGGLE_PLAY: (e) => {
      e.preventDefault()
      audioInstance && audioInstance.togglePlay()
    },
    VOL_UP: () =>
      (audioInstance.volume = toGain(toPosition(audioInstance.volume) + 0.1)),
    VOL_DOWN: () =>
      (audioInstance.volume = toGain(toPosition(audioInstance.volume) - 0.1)),
    PREV_SONG: (e) => {
      if (!e.metaKey && (loops || prevSong()))
        audioInstance && audioInstance.playPrev()
    },
    CURRENT_SONG: () => {
      window.location.href = `#/album/${playerState.current?.song.albumId}/show`
    },
    NEXT_SONG: (e) => {
      if (!e.metaKey && (loops || nextSong()))
        audioInstance && audioInstance.playNext()
    },
    SHUFFLE: () => dispatch(setShuffle(!playerState.shuffled)),
    REPEAT: () => dispatch(cycleRepeat(playerState.mode)),
  }
}

export default keyHandlers
