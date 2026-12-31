import {
  CloudIcon,
  DashboardIcon,
  KeyIcon,
  LibraryIcon,
  PaletteIcon,
  PluginIcon,
  SettingsIcon,
  ShareIcon,
  StatsIcon,
  UsersIcon,
} from './icons'
import config from '../config'

const matchExact = (path) => (pathname) => pathname === path

const matchSection = (path) => (pathname) =>
  pathname === path || pathname.startsWith(`${path}/`)

export const adminItems = [
  {
    key: 'overview',
    to: '/admin',
    label: 'Overview',
    icon: DashboardIcon,
    match: matchExact('/admin'),
  },
  {
    key: 'users',
    to: '/user',
    label: 'Users',
    icon: UsersIcon,
    match: matchSection('/user'),
  },
  {
    key: 'listening',
    to: '/admin/listening',
    label: 'Listening',
    icon: StatsIcon,
    match: matchSection('/admin/listening'),
  },
  {
    key: 'libraries',
    to: '/library',
    label: 'Libraries',
    icon: LibraryIcon,
    match: matchSection('/library'),
  },
  {
    key: 'storage',
    to: '/admin/storage',
    label: 'Storage',
    icon: CloudIcon,
    match: matchSection('/admin/storage'),
  },
  {
    key: 'auth',
    to: '/admin/auth',
    label: 'Auth providers',
    icon: KeyIcon,
    match: matchSection('/admin/auth'),
  },
  {
    key: 'branding',
    to: '/admin/branding',
    label: 'Branding',
    icon: PaletteIcon,
    match: matchSection('/admin/branding'),
  },
  {
    key: 'share-page',
    to: '/admin/share-page',
    label: 'Share page',
    icon: ShareIcon,
    match: matchSection('/admin/share-page'),
  },
  ...(config.pluginsEnabled
    ? [
        {
          key: 'plugins',
          to: '/plugin',
          label: 'Plugins',
          icon: PluginIcon,
          match: matchSection('/plugin'),
        },
      ]
    : []),
  {
    key: 'settings',
    to: '/admin/settings',
    label: 'Server settings',
    icon: SettingsIcon,
    match: matchSection('/admin/settings'),
  },
]

const adminRoots = ['/admin', '/user', '/library', '/plugin', '/missing']

export const isAdminPath = (pathname) =>
  adminRoots.some(
    (root) => pathname === root || pathname.startsWith(`${root}/`),
  )
