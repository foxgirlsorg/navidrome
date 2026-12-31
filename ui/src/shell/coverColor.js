import { useEffect, useState } from 'react'
import { useImageUrl } from '../common/useImageUrl'
import { averageColor } from './useCoverTint'

export const INK = '#141210'
const PAPER = '#ffffff'

const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// The text colour that reads best on a cover's colour: dark or white, always at least 4.5 to 1.
export const inkOn = (rgb) => {
  const l = luminance(rgb)
  const onInk = (l + 0.05) / (luminance([20, 18, 16]) + 0.05)
  return onInk >= 1.05 / (l + 0.05) ? INK : PAPER
}

// The same colour, dark enough for white text and the accent.
export const deepen = (rgb) => {
  const luma = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114
  const k = Math.min(1, 52 / Math.max(1, luma))
  return rgb.map((v) => Math.round(v * k))
}

export const css = (rgb) => `rgb(${rgb.join(',')})`

// The colour of a cover, once it has loaded.
export const useCoverColor = (url) => {
  const { imgUrl } = useImageUrl(url)
  const [color, setColor] = useState(null)
  useEffect(() => {
    if (!imgUrl) return undefined
    let gone = false
    const img = new Image()
    img.onload = () => !gone && setColor(averageColor(img))
    img.src = imgUrl
    return () => {
      gone = true
    }
  }, [imgUrl])
  return { color, imgUrl }
}
