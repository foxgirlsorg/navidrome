import { useEffect } from 'react'

// Sets --cover on the element from the first cover on pages that have a big one (album, playlist,
// artist). Covers load late, so poll briefly after each navigation.
export const useCoverGlow = (ref, pathname, enabled) => {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    el.style.removeProperty('--cover')
    if (!enabled) return undefined
    let tries = 0
    const timer = setInterval(() => {
      const img = [...el.querySelectorAll('main img')].find(
        (i) => i.complete && i.naturalWidth > 0 && i.width >= 120,
      )
      if (img) {
        el.style.setProperty('--cover', `url("${img.src}")`)
        clearInterval(timer)
      } else if (++tries > 15) {
        clearInterval(timer)
      }
    }, 250)
    return () => clearInterval(timer)
  }, [ref, pathname, enabled])
}

// Average colour of an image, muted so it works as a flat band behind text.
export const averageColor = (img) => {
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 16
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, 16, 16)
    const d = ctx.getImageData(0, 0, 16, 16).data
    const sum = [0, 0, 0]
    for (let i = 0; i < d.length; i += 4) {
      sum[0] += d[i]
      sum[1] += d[i + 1]
      sum[2] += d[i + 2]
    }
    return sum.map((v) => Math.round((v / (d.length / 4)) * 0.85))
  } catch {
    return null
  }
}
