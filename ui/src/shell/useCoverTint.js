import { useEffect } from 'react'
import { css, inkOn } from './coverColor'

// Colours the head of pages that have a big cover (album, playlist, artist) from that cover.
// Covers load late, so poll briefly after each navigation.
export const useCoverField = (ref, pathname, enabled) => {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    el.style.removeProperty('--page')
    el.style.removeProperty('--page-ink')
    if (!enabled) return undefined
    let tries = 0
    const timer = setInterval(() => {
      const img = [...el.querySelectorAll('main img')].find(
        (i) => i.complete && i.naturalWidth > 0 && i.width >= 110,
      )
      const color = img && averageColor(img)
      if (color && !pale(color)) {
        el.style.setProperty('--page', css(color))
        el.style.setProperty('--page-ink', inkOn(color))
      }
      if (color || ++tries > 60) clearInterval(timer)
    }, 100)
    return () => clearInterval(timer)
  }, [ref, pathname, enabled])
}

// White and light grey (mostly the placeholder picture) would glare on the dark page.
const pale = (rgb) =>
  Math.min(...rgb) > 170 && Math.max(...rgb) - Math.min(...rgb) < 12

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
