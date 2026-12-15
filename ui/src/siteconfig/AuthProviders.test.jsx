import React from 'react'
import {
  render,
  screen,
  waitFor,
  fireEvent,
  within,
} from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import AuthProviders from './AuthProviders'

const mocks = vi.hoisted(() => ({
  httpClient: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../dataProvider/httpClient', () => ({
  default: (...args) => mocks.httpClient(...args),
}))

vi.mock('react-admin', () => ({
  Title: () => null,
  useNotify: () => mocks.notify,
  usePermissions: () => ({ permissions: 'admin', loaded: true }),
  useTranslate: () => (key, opts) => (opts && opts._) || key,
}))

const providerFixture = (iconUrl) => ({
  providers: [
    {
      id: 'corp',
      name: 'Corp SSO',
      type: 'oidc',
      enabled: true,
      issuer: 'https://sso.example.com',
      iconUrl,
    },
  ],
})

const renderWith = async (iconUrl) => {
  mocks.httpClient.mockResolvedValue({ json: providerFixture(iconUrl) })
  const utils = render(<AuthProviders />)
  await waitFor(() =>
    expect(screen.getByDisplayValue('Corp SSO')).toBeInTheDocument(),
  )
  return utils
}

describe('<AuthProviders /> icon picker', () => {
  beforeEach(() => {
    mocks.httpClient.mockReset()
  })

  it('previews a built-in icon when iconUrl is builtin:<key>', async () => {
    const { container } = await renderWith('builtin:okta')

    const preview = container.querySelector('svg[data-icon-key="okta"]')
    expect(preview).not.toBeNull()
    expect(screen.queryByText('Icon URL (http(s) or /path)')).toBeNull()
  })

  it('shows the custom URL field and an image preview for a custom URL', async () => {
    const { container } = await renderWith('https://cdn.example.com/x.png')

    expect(
      screen.getByDisplayValue('https://cdn.example.com/x.png'),
    ).toBeInTheDocument()
    expect(
      container.querySelector('img[src="https://cdn.example.com/x.png"]'),
    ).not.toBeNull()
  })

  it('previews the auto-detected icon when iconUrl is empty', async () => {
    const { container } = await renderWith('')

    // The name and issuer contain no known brand, so the generic icon is shown
    expect(
      container.querySelector('svg[data-icon-key="generic"]'),
    ).not.toBeNull()
  })

  it('keeps the custom URL field open while the URL is still empty', async () => {
    await renderWith('')

    // Opening the select and choosing "Custom URL…" should reveal an empty URL field
    const select = screen.getByRole('button', { name: /auto-detect/i })
    fireEvent.mouseDown(select)
    const listbox = within(screen.getByRole('listbox'))
    fireEvent.click(listbox.getByText('Custom URL…'))

    expect(
      screen.getAllByText('Icon URL (http(s) or /path)').length,
    ).toBeGreaterThan(0)
  })
})
