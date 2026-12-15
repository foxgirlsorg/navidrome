import { baseUrl } from '../utils'

const AUTH_HEADER = 'X-ND-Authorization'
const MAX_INPUT_BYTES = 10 * 1024 * 1024
const MAX_SIDE = 256
const JPEG_QUALITY = 0.9

// userId -> Promise<string|null>, shared by every UserAvatar that asks
const requests = new Map()
// userId -> object URL of the currently loaded picture
const objectUrls = new Map()
const subscribers = new Set()

const authHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { [AUTH_HEADER]: `Bearer ${token}` } : {}
}

const avatarEndpoint = (userId) =>
  baseUrl(`/api/avatar/${encodeURIComponent(userId)}`)

const fetchAvatar = async (userId) => {
  const res = await fetch(avatarEndpoint(userId), {
    headers: authHeaders(),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Avatar request failed: ${res.status}`)
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

// Resolves to an object URL, or null when the user has no picture.
// Only a 404 is cached as null; other failures are retried on the next call.
export const getAvatarUrl = (userId) => {
  if (!userId) return Promise.resolve(null)
  if (requests.has(userId)) return requests.get(userId)

  const request = fetchAvatar(userId)
    .then((url) => {
      if (requests.get(userId) !== request) {
        // Invalidated while loading: discard this result
        if (url) URL.revokeObjectURL(url)
        return null
      }
      if (url) objectUrls.set(userId, url)
      return url
    })
    .catch(() => {
      if (requests.get(userId) === request) requests.delete(userId)
      return null
    })
  requests.set(userId, request)
  return request
}

export const invalidateAvatar = (userId) => {
  const url = objectUrls.get(userId)
  if (url) URL.revokeObjectURL(url)
  objectUrls.delete(userId)
  requests.delete(userId)
  subscribers.forEach((fn) => fn(userId))
}

export const subscribeAvatar = (fn) => {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Unsupported image'))
    }
    img.src = url
  })

// Center-crops to a square, scales down to at most MAX_SIDE, and encodes as JPEG.
const downsizeToJpeg = async (file) => {
  const img = await loadImage(file)
  const crop = Math.min(img.naturalWidth, img.naturalHeight)
  if (!crop) throw new Error('Unsupported image')
  const side = Math.min(MAX_SIDE, crop)
  const sx = (img.naturalWidth - crop) / 2
  const sy = (img.naturalHeight - crop) / 2

  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side
  const ctx = canvas.getContext('2d')
  // JPEG has no alpha channel; fill first so transparent pixels are not black
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, side, side)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, crop, crop, 0, 0, side, side)

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not encode image')),
      'image/jpeg',
      JPEG_QUALITY,
    ),
  )
}

export const uploadAvatar = async (userId, file) => {
  if (!file) throw new Error('No file selected')
  if (file.size > MAX_INPUT_BYTES) throw new Error('Image is larger than 10 MB')
  const blob = await downsizeToJpeg(file)

  const form = new FormData()
  form.append('file', blob, 'avatar.jpg')
  const res = await fetch(avatarEndpoint(userId), {
    method: 'POST',
    headers: authHeaders(),
    body: form,
  })
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
  invalidateAvatar(userId)
}

export const removeAvatar = async (userId) => {
  const res = await fetch(avatarEndpoint(userId), {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!res.ok && res.status !== 404) {
    throw new Error(`Remove failed: ${res.status}`)
  }
  invalidateAvatar(userId)
}
