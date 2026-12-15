import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, beforeEach, vi } from 'vitest'
import { Provider } from 'react-redux'
import { createStore } from 'redux'
import { createMuiTheme } from '@material-ui/core/styles'
import Login from './Login'
import config from '../config'

const mocks = vi.hoisted(() => ({
  checkAuth: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('react-admin', () => ({
  createMuiTheme: (theme) => theme,
  useCheckAuth: () => mocks.checkAuth,
  useLogin: () => vi.fn(() => Promise.resolve()),
  useNotify: () => vi.fn(),
  useTranslate: () => (x) => x,
  useVersion: () => 1,
}))

vi.mock('react-router-dom', () => ({
  useHistory: () => ({ push: mocks.push, replace: mocks.replace }),
  useLocation: () => ({ search: '' }),
}))

vi.mock('../themes/useCurrentTheme', () => ({
  default: () => createMuiTheme({}),
}))

vi.mock('./Notification', () => ({
  default: () => <div />,
}))

const renderLogin = () =>
  render(
    <Provider store={createStore(() => ({}))}>
      <Login location={{}} />
    </Provider>,
  )

describe('<Login />', () => {
  beforeEach(() => {
    mocks.checkAuth.mockReset()
    mocks.push.mockReset()
    mocks.replace.mockReset()
  })

  it('replaces the login page with the home page when already signed in', async () => {
    mocks.checkAuth.mockResolvedValue()

    renderLogin()

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/'))
    expect(mocks.checkAuth).toHaveBeenCalledWith({}, false)
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('shows the login form when the user is not signed in', async () => {
    mocks.checkAuth.mockRejectedValue()

    renderLogin()

    await waitFor(() => expect(mocks.checkAuth).toHaveBeenCalledWith({}, false))
    expect(screen.getByText('ra.auth.sign_in')).toBeInTheDocument()
    expect(mocks.replace).not.toHaveBeenCalled()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('injects the admin login CSS into the document head and removes it on unmount', async () => {
    mocks.checkAuth.mockRejectedValue()
    config.loginCss = '.login-test-marker { color: red; }'

    const { unmount } = renderLogin()

    await waitFor(() =>
      expect(
        document.head.querySelector('style[data-nd-login-css]'),
      ).not.toBeNull(),
    )
    expect(
      document.head.querySelector('style[data-nd-login-css]').textContent,
    ).toBe('.login-test-marker { color: red; }')

    unmount()
    expect(document.head.querySelector('style[data-nd-login-css]')).toBeNull()
    config.loginCss = undefined
  })

  it('renders each SSO provider with its icon below an or divider', async () => {
    mocks.checkAuth.mockRejectedValue()
    config.authProviders = [
      { id: 'gh', name: 'GitHub', iconUrl: '' },
      { id: 'corp', name: 'Corp', iconUrl: 'https://example.com/corp.png' },
    ]

    const { container } = renderLogin()

    await waitFor(() =>
      expect(screen.getAllByText('login.signInWith')).toHaveLength(2),
    )
    expect(screen.getByText('login.or')).toBeInTheDocument()
    expect(
      container.querySelector('svg[data-icon-key="github"]'),
    ).not.toBeNull()
    expect(
      container.querySelector('img[src="https://example.com/corp.png"]'),
    ).not.toBeNull()
    config.authProviders = undefined
  })
})
