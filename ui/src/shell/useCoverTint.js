import { useEffect } from 'react'

const FALLBACK = '#2a2a2a'

// Average colour of an image, darkened so white text stays readable on it.
const tintOf = (img) => {
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 16
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, 16, 16)
    const d = ctx.getImageData(0, 0, 16, 16).data
    let r = 0
    let g = 0
    let b = 0
    let n = 0
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue
      r += d[i]
      g += d[i + 1]
      b += d[i + 2]
      n++
    }
    if (!n) return FALLBACK
    const k = 0.62
    return `rgb(${Math.round((r / n) * k)}, ${Math.round((g / n) * k)}, ${Math.round((b / n) * k)})`
  } catch {
    return FALLBACK
  }
}

// Sets --tint on the element from the first cover on pages that have a big one (album, playlist,
// artist). Covers load late, so poll briefly after each navigation.
export const useCoverTint = (ref, pathname, enabled) => {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    el.style.setProperty('--tint', FALLBACK)
    if (!enabled) return undefined
    let tries = 0
    const timer = setInterval(() => {
      const img = [...el.querySelectorAll('main img')].find(
        (i) => i.complete && i.naturalWidth > 0 && i.width >= 120,
      )
      if (img) {
        el.style.setProperty('--tint', tintOf(img))
        clearInterval(timer)
      } else if (++tries > 15) {
        clearInterval(timer)
      }
    }, 250)
    return () => clearInterval(timer)
  }, [ref, pathname, enabled])
}
