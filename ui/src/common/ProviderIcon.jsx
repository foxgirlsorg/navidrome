import React from 'react'
import PropTypes from 'prop-types'

// Built-in provider icons. These are simplified, hand-written glyphs (no external assets, no
// network). Brand colours are used where they help recognition; the rest follow currentColor
// so they stay legible on the dark login surface.
const BUILTIN_PREFIX = 'builtin:'
const CURRENT = 'currentColor'

const ICONS = {
  google: () => (
    <g fill="none" strokeWidth="3.5">
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="#34A853"
        strokeDasharray="12.57 50.27"
      />
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="#FBBC05"
        strokeDasharray="12.57 50.27"
        transform="rotate(90 12 12)"
      />
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="#EA4335"
        strokeDasharray="12.57 50.27"
        transform="rotate(180 12 12)"
      />
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="#4285F4"
        strokeDasharray="12.57 50.27"
        transform="rotate(270 12 12)"
      />
      <rect x="12" y="10.5" width="8" height="3" fill="#4285F4" stroke="none" />
    </g>
  ),
  github: (c) => (
    <path
      fill={c}
      d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"
    />
  ),
  gitlab: (c) => (
    <path
      fill={c}
      d="M12 21.5L2.2 14.2 4.1 8.1h3.2l2.1-5.4h5.2l2.1 5.4h3.2l1.9 6.1z"
    />
  ),
  microsoft: () => (
    <g>
      <rect x="3" y="3" width="8" height="8" fill="#F25022" />
      <rect x="13" y="3" width="8" height="8" fill="#7FBA00" />
      <rect x="3" y="13" width="8" height="8" fill="#00A4EF" />
      <rect x="13" y="13" width="8" height="8" fill="#FFB900" />
    </g>
  ),
  discord: (c) => (
    <path
      fill={c === CURRENT ? '#5865F2' : c}
      d="M19.7 5.3A17 17 0 0 0 15.5 4l-.5 1a15.7 15.7 0 0 0-6 0L8.5 4a17 17 0 0 0-4.2 1.3C1.7 9.3 1 13.2 1.3 17a17 17 0 0 0 5.2 2.6l1.1-1.8a11 11 0 0 1-1.7-.8l.4-.3a12 12 0 0 0 10.4 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.8A17 17 0 0 0 22.7 17c.4-4.4-.7-8.3-3-11.7zM8.9 14.7c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.2 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"
    />
  ),
  apple: (c) => (
    <path
      fill={c}
      d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 6.9 1.2 9.1.8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.9zM14.2 5.8c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z"
    />
  ),
  facebook: (c) => (
    <g>
      <circle cx="12" cy="12" r="12" fill={c === CURRENT ? '#1877F2' : c} />
      <path
        fill="#fff"
        d="M13.5 22v-7.5h2.5l.4-3h-2.9V9.6c0-.9.3-1.5 1.5-1.5h1.6V5.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.5V22z"
      />
    </g>
  ),
  twitter: (c) => (
    <path
      fill={c}
      d="M18.2 2.3h3.4l-7.4 8.5L23 21.7h-6.8l-5.3-7-6.1 7H1.4l7.9-9.1L1 2.3h7l4.8 6.4 5.4-6.4zm-1.2 17.4h1.9L7.1 4.2H5.1l11.9 15.5z"
    />
  ),
  okta: (c) => (
    <circle
      cx="12"
      cy="12"
      r="8"
      fill="none"
      stroke={c === CURRENT ? '#007DC1' : c}
      strokeWidth="4"
    />
  ),
  auth0: (c) => (
    <path
      fillRule="evenodd"
      fill={c === CURRENT ? '#EB5424' : c}
      d="M12 3L21 19H3z M12 9.5L8.5 15.5h7z"
    />
  ),
  keycloak: (c) => (
    <g fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round">
      <circle cx="8" cy="12" r="4.5" />
      <path d="M12.5 12H21M18 12v3M21 12v2" />
    </g>
  ),
  authentik: (c) => (
    <g
      fill="none"
      stroke={c === CURRENT ? '#FD4B2D' : c}
      strokeWidth="3.5"
      strokeLinecap="round"
    >
      <path d="M17.5 6.5A8.5 8.5 0 1 0 17.5 17.5" />
      <circle
        cx="12"
        cy="12"
        r="2.5"
        fill={c === CURRENT ? '#FD4B2D' : c}
        stroke="none"
      />
    </g>
  ),
  authelia: (c) => (
    <path fill={c} d="M12 2.5l8 3v6c0 5-3.5 8.8-8 10-4.5-1.2-8-5-8-10v-6z" />
  ),
  logto: (c) => (
    <path fill={c === CURRENT ? '#FF5B2E' : c} d="M6 4h3.2v12.8H17V20H6z" />
  ),
  forgejo: (c) => (
    <path
      fill={c === CURRENT ? '#FB923C' : c}
      d="M7 4h10v3H10.5v4h5.5v3h-5.5v6H7z"
    />
  ),
  gitea: (c) => (
    <path
      fill="none"
      stroke={c === CURRENT ? '#609926' : c}
      strokeWidth="3"
      d="M18.2 7.6A7 7 0 1 0 19 12h-7"
    />
  ),
  generic: (c) => (
    <g fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round">
      <circle cx="8" cy="12" r="4.5" />
      <path d="M12.5 12H21M18 12v3M21 12v2" />
    </g>
  ),
}

export const PROVIDER_ICON_KEYS = Object.keys(ICONS)

// Order matters only where one pattern could match another provider's name.
const DETECTORS = [
  ['google', /google/],
  ['github', /github/],
  ['gitlab', /gitlab/],
  ['gitea', /gitea/],
  ['forgejo', /forgejo|codeberg/],
  ['microsoft', /microsoft|azure|entra|office ?365/],
  ['discord', /discord/],
  ['apple', /apple/],
  ['facebook', /facebook/],
  ['twitter', /twitter|x\.com/],
  ['okta', /okta/],
  ['auth0', /auth0/],
  ['keycloak', /keycloak/],
  ['authentik', /authentik/],
  ['authelia', /authelia/],
  ['logto', /logto/],
]

// Returns a built-in key for the provider, matched against its id, name and issuer.
// eslint-disable-next-line react-refresh/only-export-components
export const detectProviderIcon = (provider = {}) => {
  const text = [provider.id, provider.name, provider.issuer]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  const match = DETECTORS.find(([, pattern]) => pattern.test(text))
  return match ? match[0] : 'generic'
}

const isImageUrl = (url) => /^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url)

const ProviderIcon = ({ provider = {}, size = 20, className, style }) => {
  const iconUrl =
    typeof provider.iconUrl === 'string' ? provider.iconUrl.trim() : ''

  if (isImageUrl(iconUrl)) {
    return (
      <img
        src={iconUrl}
        alt=""
        width={size}
        height={size}
        className={className}
        style={{ width: size, height: size, objectFit: 'contain', ...style }}
      />
    )
  }

  let key
  if (iconUrl.startsWith(BUILTIN_PREFIX)) {
    const requested = iconUrl.slice(BUILTIN_PREFIX.length)
    key = PROVIDER_ICON_KEYS.includes(requested) ? requested : 'generic'
  } else {
    key = detectProviderIcon(provider)
  }

  const render = ICONS[key]
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      data-icon-key={key}
      className={className}
      style={{ display: 'block', flexShrink: 0, ...style }}
    >
      {render(CURRENT)}
    </svg>
  )
}

ProviderIcon.propTypes = {
  provider: PropTypes.shape({
    id: PropTypes.string,
    name: PropTypes.string,
    issuer: PropTypes.string,
    iconUrl: PropTypes.string,
  }),
  size: PropTypes.number,
  className: PropTypes.string,
  style: PropTypes.object,
}

export default ProviderIcon
