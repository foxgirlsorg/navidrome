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
    protocol: 2,
  })
  return url ? baseUrl(url) : ''
}

const answer = async (res) => {
  const body = (await res.json())['subsonic-response']
  if (body.status !== 'ok') throw new Error(body.error?.message)
  return body
}

const post = async (endpoint, params) => {
  const [path, query] = subsonic.url(endpoint, null, params).split('?')
  const res = await fetch(baseUrl(path), {
    method: 'POST',
    body: new URLSearchParams(query),
    // Reports wait for each other, so none may hang.
    signal: AbortSignal.timeout?.(10000),
  })
  return answer(res)
}

export const sendState = (state) =>
  post('connectState', { deviceId, state: JSON.stringify(state) })

// `change` is a whole `queue`, or an `edit` of the last one sent.
export const sendQueue = (change) => {
  const [[kind, value]] = Object.entries(change)
  return post('connectQueue', { deviceId, [kind]: JSON.stringify(value) })
}

export const fetchQueue = async () => {
  const res = await fetch(baseUrl(subsonic.url('connectQueue')))
  const { number, version, source, entry } = (await answer(res)).connectQueue
  return { number, version, source, entries: entry || [] }
}

export const sendCommand = (target, command) =>
  post('connectCommand', {
    deviceId,
    target,
    command: JSON.stringify(command),
  })

export const sessionAction = (action, params) =>
  post('connectSession', { deviceId, action, ...params })
