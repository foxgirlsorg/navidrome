import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ServerListening from './ServerListening'

const mocks = vi.hoisted(() => ({ httpClient: vi.fn(), permissions: 'admin' }))

vi.mock('../dataProvider/httpClient', () => ({
  default: (...args) => mocks.httpClient(...args),
}))
vi.mock('react-admin', () => ({
  useLocale: () => 'en',
  useTranslate: () => (key) => key,
  usePermissions: () => ({ permissions: mocks.permissions, loaded: true }),
}))

const user = (i, plays) => ({
  id: `u${i}`,
  name: `User ${i}`,
  plays,
  duration: plays * 60,
  songsPlayed: plays,
  lastPlayed: 0,
})
const listening = {
  plays: 5,
  duration: 300,
  songsPlayed: 5,
  favourites: 0,
  topArtists: [],
  topSongs: [],
  history: [],
  historyEnabled: true,
}

const show = (users, userId) => {
  mocks.httpClient.mockResolvedValue({ json: { users, listening } })
  render(
    <MemoryRouter>
      <ServerListening userId={userId} />
    </MemoryRouter>,
  )
}

describe('<ServerListening />', () => {
  beforeEach(() => {
    mocks.httpClient.mockReset()
    mocks.permissions = 'admin'
  })

  it('links every user to their own listening, the first ten at once', async () => {
    show(Array.from({ length: 12 }, (_, i) => user(i, 12 - i)))
    expect(await screen.findByText('User 9')).toHaveAttribute(
      'href',
      '/admin/listening/u9',
    )
    expect(screen.queryByText('User 11')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('stats.server.showAll'))
    expect(screen.getByText('User 11')).toBeInTheDocument()
  })

  it("asks for one user's plays and names them", async () => {
    show([user(1, 5), user(2, 0)], 'u1')
    expect(
      await screen.findByRole('heading', { name: 'User 1' }),
    ).toBeInTheDocument()
    expect(mocks.httpClient.mock.calls[0][0]).toMatch(
      /\/stats\/listening\?user=u1$/,
    )
    expect(screen.queryByText('User 2')).not.toBeInTheDocument()
    expect(screen.queryByText(/^stats\.mostPlayed/)).not.toBeInTheDocument()
  })

  it('says when a user does not exist, without charts', async () => {
    show([user(1, 5)], 'gone')
    expect(
      await screen.findByText('stats.server.unknownUser'),
    ).toBeInTheDocument()
    expect(screen.queryByText('stats.plays')).not.toBeInTheDocument()
  })

  it('asks the server for nothing when the user is not an admin', () => {
    mocks.permissions = 'regular'
    show([user(1, 5)])
    expect(screen.getByText('stats.server.adminOnly')).toBeInTheDocument()
    expect(mocks.httpClient).not.toHaveBeenCalled()
  })
})
