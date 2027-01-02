import { showNotification } from 'react-admin'
import { PLAYER_ADD_TRACKS, PLAYER_PLAY_NEXT } from '../actions'
import { deviceId, sendCommand } from './client'
import { queueTarget } from './logic'

// Songs added while another device is shown go to the queue that is on the screen.
export const connectMiddleware = (store) => (next) => (action) => {
  const adds =
    action.type === PLAYER_ADD_TRACKS || action.type === PLAYER_PLAY_NEXT
  const { connect } = store.getState()
  if (!adds || action.here || !connect) return next(action)
  const to = queueTarget(connect, deviceId)
  if (!to) return next(action)
  const tell = (text, type) => store.dispatch(showNotification(text, type))
  if (!to.allowed) {
    tell('connect.queueLocked', 'warning')
    return undefined
  }
  const queue = Object.values(action.data).map((s) => s.mediaFileId || s.id)
  if (!queue.length) return undefined
  sendCommand(to.target, {
    action: 'add',
    queue,
    next: action.type === PLAYER_PLAY_NEXT,
  }).then(
    () => tell('connect.added', 'info'),
    () => tell('connect.unreachable', 'warning'),
  )
  return undefined
}
