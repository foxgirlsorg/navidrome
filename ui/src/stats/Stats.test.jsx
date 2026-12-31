import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Stats from './Stats'

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }))

vi.mock('../dataProvider/httpClient', () => ({
  default: (...args) => mocks.httpClient(...args),
}))
vi.mock('react-admin', () => ({
  useLocale: () => 'en',
  useTranslate: () => (key) => key,
}))

const MB = 1024 * 1024
const stats = {
  songs: 4,
  size: 100 * MB,
  duration: 600,
  unknownYear: 0,
  albums: 1,
  artists: 1,
  genres: 0,
  playlists: 0,
  missingSongs: 0,
  codecs: [{ name: 'flac', songs: 4, size: 100 * MB }],
  qualities: [{ name: 'lossless', songs: 4, size: 100 * MB }],
  decades: [],
  lengths: [{ name: '2', songs: 4, size: 100 * MB }],
  topGenres: [],
  topArtists: [],
  libraries: [{ id: '1', name: 'Main', songs: 4, size: 100 * MB }],
  added: [{ day: 1750000000, songs: 4, size: 100 * MB }],
  listening: {
    plays: 0,
    duration: 0,
    songsPlayed: 0,
    favourites: 0,
    topArtists: [],
    topSongs: [],
    history: [],
    historyEnabled: true,
  },
}

const show = (json) => {
  mocks.httpClient.mockResolvedValue({ json })
  render(
    <MemoryRouter>
      <Stats />
    </MemoryRouter>,
  )
}

describe('<Stats />', () => {
  beforeEach(() => mocks.httpClient.mockReset())

  it('adds covers and the database to the total size', async () => {
    show({
      ...stats,
      storage: {
        images: 2,
        imagesSize: 20 * MB,
        imageSources: [{ source: 'folder', images: 2, size: 20 * MB }],
        databaseSize: 5 * MB,
      },
    })
    expect(await screen.findByText('125 MB')).toBeInTheDocument()
    expect(screen.getByText('2 stats.sources.folder')).toBeInTheDocument()
  })

  it('shows only the music to a user without storage details', async () => {
    show(stats)
    expect(await screen.findByText('stats.totalSize')).toBeInTheDocument()
    expect(screen.queryByText('stats.covers')).not.toBeInTheDocument()
    expect(screen.getByText('stats.noPlays')).toBeInTheDocument()
  })

  it('says when plays have no dates because history is off', async () => {
    show({
      ...stats,
      listening: { ...stats.listening, plays: 3, historyEnabled: false },
    })
    expect(await screen.findByText('stats.historyDisabled')).toBeInTheDocument()
  })

  it('tells an empty library apart from an error, which can be retried', async () => {
    mocks.httpClient.mockRejectedValueOnce(new Error('down'))
    show({ ...stats, songs: 0 })
    fireEvent.click(await screen.findByText('stats.retry'))
    expect(await screen.findByText('stats.empty')).toBeInTheDocument()
    expect(screen.queryByText('stats.loadError')).not.toBeInTheDocument()
  })
})
