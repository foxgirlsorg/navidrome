import config from '../config'

const LAYOUT_KEY = 'layout'
const ACCENT_KEY = 'accent'
const LAYOUTS = ['spotify', 'classic']
const HEX_COLOR = /^#[0-9a-f]{6}$/i

const validLayout = (value) => (LAYOUTS.includes(value) ? value : null)

// One-time switch: everyone who used the classic layout (and its themes) lands on the new one.
// They can still choose Classic again afterwards in Personal settings.
const MIGRATION_KEY = 'layoutMigration'
const MIGRATION_VERSION = 'spotify-1'

const migrateToNewLayout = () => {
  try {
    if (localStorage.getItem(MIGRATION_KEY) === MIGRATION_VERSION) return
    localStorage.setItem(LAYOUT_KEY, 'spotify')
    localStorage.setItem(MIGRATION_KEY, MIGRATION_VERSION)
  } catch (err) {
    // Storage unavailable: fall through to the configured default
  }
}

export const getLayoutPreference = () => {
  migrateToNewLayout()
  return getStoredLayout()
}

const getStoredLayout = () =>
  validLayout(localStorage.getItem(LAYOUT_KEY)) ||
  validLayout(config.defaultLayout) ||
  'spotify'

export const setLayoutPreference = (value) => {
  // A deliberate choice always outranks the one-time switch
  localStorage.setItem(MIGRATION_KEY, MIGRATION_VERSION)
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

// The new layout has its own default; an accent chosen by the user or admin still wins.
export const getShellAccent = () => {
  const accent = getAccentColor()
  const chosen = localStorage.getItem(ACCENT_KEY) === accent
  return !chosen && accent?.toLowerCase() === '#1ed760' ? '#de6161' : accent
}

export const setAccentColor = (value) => {
  if (value === '') {
    localStorage.removeItem(ACCENT_KEY)
  } else if (HEX_COLOR.test(value)) {
    localStorage.setItem(ACCENT_KEY, value)
  }
}
