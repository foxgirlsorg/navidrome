import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { connectUi } from '../connect/reducer'

// Pauses the player when the sleep timer runs out.
export const useSleepTimer = (audio, songDuration) => {
  const sleep = useSelector((s) => s.connect.sleep)
  const dispatch = useDispatch()
  useEffect(() => {
    if (!sleep || !audio) return undefined
    const off = () => dispatch(connectUi({ sleep: null }))
    const stop = () => {
      audio.pause()
      off()
    }
    if (sleep.at) {
      const left = sleep.at - Date.now()
      // It ran out while no song was loaded.
      if (left <= 0) {
        off()
        return undefined
      }
      const timer = setTimeout(stop, left)
      return () => clearTimeout(timer)
    }
    const onTime = () => {
      const end = Number.isFinite(audio.duration)
        ? audio.duration
        : songDuration
      if (end && end - audio.currentTime < 0.5) stop()
    }
    audio.addEventListener('timeupdate', onTime)
    return () => audio.removeEventListener('timeupdate', onTime)
  }, [sleep, audio, songDuration, dispatch])
}
