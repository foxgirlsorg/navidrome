import React from 'react'
import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import ProviderIcon, {
  PROVIDER_ICON_KEYS,
  detectProviderIcon,
} from './ProviderIcon'

describe('<ProviderIcon />', () => {
  it('renders an img for an http(s) icon URL', () => {
    const { container } = render(
      <ProviderIcon
        provider={{ id: 'x', name: 'X', iconUrl: 'https://example.com/i.png' }}
      />,
    )
    const img = container.querySelector('img')
    expect(img).not.toBeNull()
    expect(img.getAttribute('src')).toBe('https://example.com/i.png')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('renders an img for a root-relative icon URL', () => {
    const { container } = render(
      <ProviderIcon
        provider={{ id: 'x', name: 'X', iconUrl: '/icons/x.svg' }}
      />,
    )
    expect(container.querySelector('img').getAttribute('src')).toBe(
      '/icons/x.svg',
    )
  })

  it('renders the built-in icon for a builtin: value', () => {
    const { container } = render(
      <ProviderIcon
        provider={{ id: 'corp', name: 'Corp', iconUrl: 'builtin:okta' }}
        size={24}
      />,
    )
    const svg = container.querySelector('svg')
    expect(container.querySelector('img')).toBeNull()
    expect(svg.getAttribute('data-icon-key')).toBe('okta')
    expect(svg.getAttribute('width')).toBe('24')
  })

  it('auto-detects the built-in icon from the name when iconUrl is empty', () => {
    const { container } = render(
      <ProviderIcon provider={{ id: 'gh', name: 'GitHub', iconUrl: '' }} />,
    )
    expect(container.querySelector('svg').getAttribute('data-icon-key')).toBe(
      'github',
    )
  })

  it('auto-detects from the issuer text', () => {
    expect(
      detectProviderIcon({
        id: 'oidc',
        name: 'Login',
        issuer: 'https://accounts.google.com',
      }),
    ).toBe('google')
  })

  it('falls back to the generic icon when nothing matches', () => {
    const { container } = render(
      <ProviderIcon
        provider={{ id: 'sso', name: 'Company SSO', iconUrl: '' }}
      />,
    )
    expect(container.querySelector('svg').getAttribute('data-icon-key')).toBe(
      'generic',
    )
  })

  it('falls back to the generic icon for an unknown builtin key', () => {
    const { container } = render(
      <ProviderIcon
        provider={{ id: 'a', name: 'A', iconUrl: 'builtin:nope' }}
      />,
    )
    expect(container.querySelector('svg').getAttribute('data-icon-key')).toBe(
      'generic',
    )
  })

  it('exposes every built-in key including generic', () => {
    expect(PROVIDER_ICON_KEYS).toEqual(
      expect.arrayContaining([
        'google',
        'github',
        'gitlab',
        'microsoft',
        'discord',
        'apple',
        'facebook',
        'twitter',
        'okta',
        'auth0',
        'keycloak',
        'authentik',
        'authelia',
        'logto',
        'forgejo',
        'gitea',
        'generic',
      ]),
    )
    expect(PROVIDER_ICON_KEYS).toHaveLength(17)
  })
})
