import {
  getAccentColor,
  getLayoutPreference,
  setAccentColor,
  setLayoutPreference,
} from './layoutPreference'

vi.mock('../config', () => ({
  default: { defaultLayout: 'spotify', accentColor: '#1ed760' },
}))

describe('layoutPreference', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('layout', () => {
    it('falls back to the admin default when nothing is stored', () => {
      expect(getLayoutPreference()).toBe('spotify')
    })

    it('uses the local override over the admin default', () => {
      setLayoutPreference('classic')
      expect(getLayoutPreference()).toBe('classic')
    })

    it('ignores invalid stored values', () => {
      localStorage.setItem('layout', 'bogus')
      expect(getLayoutPreference()).toBe('spotify')
      localStorage.clear()
      setLayoutPreference('classic')
      setLayoutPreference('bogus')
      expect(localStorage.getItem('layout')).toBe('classic')
    })

    it('resets to the admin default when set to empty', () => {
      setLayoutPreference('classic')
      setLayoutPreference('')
      expect(localStorage.getItem('layout')).toBeNull()
      expect(getLayoutPreference()).toBe('spotify')
    })
  })

  describe('one-time switch to the new layout', () => {
    it('moves someone who was on classic to the new layout once', () => {
      localStorage.setItem('layout', 'classic')
      expect(getLayoutPreference()).toBe('spotify')
    })

    it('keeps a classic choice made afterwards', () => {
      localStorage.setItem('layout', 'classic')
      getLayoutPreference()
      setLayoutPreference('classic')
      expect(getLayoutPreference()).toBe('classic')
    })
  })

  describe('accent colour', () => {
    it('falls back to the admin default when nothing is stored', () => {
      expect(getAccentColor()).toBe('#1ed760')
    })

    it('uses the local override over the admin default', () => {
      setAccentColor('#ff0000')
      expect(getAccentColor()).toBe('#ff0000')
    })

    it('ignores invalid stored values', () => {
      localStorage.setItem('accent', 'red')
      expect(getAccentColor()).toBe('#1ed760')
      setAccentColor('#abc')
      expect(localStorage.getItem('accent')).toBe('red')
      expect(getAccentColor()).toBe('#1ed760')
    })

    it('resets to the admin default when set to empty', () => {
      setAccentColor('#ff0000')
      setAccentColor('')
      expect(localStorage.getItem('accent')).toBeNull()
      expect(getAccentColor()).toBe('#1ed760')
    })
  })
})
