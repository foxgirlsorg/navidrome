import { v4 as uuidv4 } from 'uuid'
import subsonic from '../subsonic'
import { baseUrl } from '../utils'
import { deviceName } from './logic'

const storageKey = 'connect-device'
// Kept per tab, so a reload stays the same device (and stays in its session).
export const deviceId = sessionStorage.getItem(storageKey) || uuidv4()
sessionStorage.setItem(storageKey, deviceId)

export const eventsUrl = () => {
  const url = subsonic.url('connectEvents', null, {
    deviceId,
    name: deviceName(navigator.userAgent),
    kind: 'web',
  })
  return url ? baseUrl(url) : ''
}

const post = async (endpoint, params) => {
  const [path, query] = subsonic.url(endpoint, null, params).split('?')
  const res = await fetch(baseUrl(path), {
    method: 'POST',
    body: new URLSearchParams(query),
  })
  const body = (await res.json())['subsonic-response']
  if (body.status !== 'ok') throw new Error(body.error?.message)
}

export const sendState = (state) =>
  post('connectState', { deviceId, state: JSON.stringify(state) })

export const sendCommand = (target, command) =>
  post('connectCommand', {
    deviceId,
    target,
    command: JSON.stringify(command),
  })

export const sessionAction = (action, params) =>
  post('connectSession', { deviceId, action, ...params })
