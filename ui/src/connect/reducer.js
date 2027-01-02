import { applyEdit } from './shared'

export const CONNECT_SNAPSHOT = 'CONNECT_SNAPSHOT'
export const CONNECT_UI = 'CONNECT_UI'
export const CONNECT_QUEUE = 'CONNECT_QUEUE'
export const CONNECT_EDIT = 'CONNECT_EDIT'

export const connectSnapshot = (data) => ({
  type: CONNECT_SNAPSHOT,
  data,
  receivedAt: Date.now(),
})

export const connectUi = (data) => ({ type: CONNECT_UI, data })
export const connectQueue = (data) => ({ type: CONNECT_QUEUE, data })
export const connectEdit = (data) => ({ type: CONNECT_EDIT, data })

const initialState = {
  devices: [],
  // The main device { deviceId, number, queueVersion } and its queue, from a server that keeps one.
  active: null,
  shared: null,
  // The session this device is in, or else the one another device of the user is in.
  session: null,
  accountSession: null,
  invites: [],
  receivedAt: 0,
  panelOpen: false,
  chosen: null,
  // The other device whose controls are on the screen.
  shown: null,
  barVisible: false,
  side: null,
  fullscreen: false,
  // The sleep timer: { at: time } or { end: true } for the end of the song.
  sleep: null,
}

export const connectReducer = (state = initialState, action) => {
  switch (action.type) {
    case CONNECT_SNAPSHOT:
      return {
        ...state,
        devices: action.data.devices,
        active: action.data.active || null,
        // Every device goes along to a new main one, whatever it showed before.
        chosen:
          state.active?.number === action.data.active?.number
            ? state.chosen
            : null,
        session: action.data.session || null,
        accountSession: action.data.accountSession || null,
        invites: action.data.invites || [],
        receivedAt: action.receivedAt,
      }
    case CONNECT_QUEUE:
      return { ...state, shared: action.data }
    case CONNECT_EDIT: {
      // A missed edit shows by the version, and the queue is read again.
      const shared = applyEdit(state.shared, action.data)
      return shared ? { ...state, shared } : state
    }
    case CONNECT_UI:
      return { ...state, ...action.data }
    default:
      return state
  }
}
