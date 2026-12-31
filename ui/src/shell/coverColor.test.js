import { describe, expect, it } from 'vitest'
import { deepen, inkOn } from './coverColor'

const luminance = (rgb) =>
  rgb
    .map((v) => v / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

const colours = []
for (let r = 0; r < 256; r += 51)
  for (let g = 0; g < 256; g += 51)
    for (let b = 0; b < 256; b += 51) colours.push([r, g, b])
for (let v = 90; v < 150; v += 2) colours.push([v, v, v])

describe('cover colours', () => {
  it('always carry readable text', () => {
    colours.forEach((c) =>
      expect(contrast(c, rgbOf(inkOn(c)))).toBeGreaterThanOrEqual(4.3),
    )
  })

  it('are dark enough for white text in the full-screen player', () => {
    colours.forEach((c) =>
      expect(contrast(deepen(c), [255, 255, 255])).toBeGreaterThanOrEqual(7),
    )
  })
})
