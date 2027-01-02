export const CONNECT_SNAPSHOT = 'CONNECT_SNAPSHOT'
export const CONNECT_UI = 'CONNECT_UI'

export const connectSnapshot = (data) => ({
  type: CONNECT_SNAPSHOT,
  data,
  receivedAt: Date.now(),
})

export const connectUi = (data) => ({ type: CONNECT_UI, data })

const initialState = {
  devices: [],
  // The session this device is in, or else the one another device of the user is in.
  session: null,
  accountSession: null,
  invites: [],
  receivedAt: 0,
  panelOpen: false,
  chosen: null,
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
        session: action.data.session || null,
        accountSession: action.data.accountSession || null,
        invites: action.data.invites || [],
        receivedAt: action.receivedAt,
      }
    case CONNECT_UI:
      return { ...state, ...action.data }
    default:
      return state
  }
}
