import config from '../config'

const LAYOUT_KEY = 'layout'
const ACCENT_KEY = 'accent'
const LAYOUTS = ['spotify', 'classic']
const HEX_COLOR = /^#[0-9a-f]{6}$/i

const validLayout = (value) => (LAYOUTS.includes(value) ? value : null)

export const getLayoutPreference = () =>
  validLayout(localStorage.getItem(LAYOUT_KEY)) ||
  validLayout(config.defaultLayout) ||
  'spotify'

export const setLayoutPreference = (value) => {
  if (value === '') {
    localStorage.removeItem(LAYOUT_KEY)
  } else if (validLayout(value)) {
    localStorage.setItem(LAYOUT_KEY, value)
  }
}

export const getAccentColor = () => {
  const stored = localStorage.getItem(ACCENT_KEY)
  if (stored && HEX_COLOR.test(stored)) {
    return stored
  }
  return config.accentColor
}

export const setAccentColor = (value) => {
  if (value === '') {
    localStorage.removeItem(ACCENT_KEY)
  } else if (HEX_COLOR.test(value)) {
    localStorage.setItem(ACCENT_KEY, value)
  }
}
