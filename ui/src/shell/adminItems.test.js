import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const loadPluginsItem = async (pluginsEnabled) => {
  vi.doMock('../config', () => ({ default: { pluginsEnabled } }))
  const { adminItems } = await import('./adminItems')
  return adminItems.find((item) => item.key === 'plugins')
}

describe('adminItems', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.doUnmock('../config'))

  it('links to the plugins page', async () => {
    const item = await loadPluginsItem(true)
    expect(item.to).toBe('/plugin')
    expect(item.match('/plugin/audiomuseai/show')).toBe(true)
  })

  it('leaves plugins out when the server has them turned off', async () => {
    expect(await loadPluginsItem(false)).toBeUndefined()
  })
})
