import PeopleIcon from '@material-ui/icons/People'
import LibraryMusicIcon from '@material-ui/icons/LibraryMusic'
import VpnKeyIcon from '@material-ui/icons/VpnKey'
import PaletteIcon from '@material-ui/icons/Palette'
import SettingsIcon from '@material-ui/icons/Settings'
import DashboardIcon from '@material-ui/icons/Dashboard'
import CloudQueueIcon from '@material-ui/icons/CloudQueue'
import ShareIcon from '@material-ui/icons/Share'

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
    icon: PeopleIcon,
    match: matchSection('/user'),
  },
  {
    key: 'libraries',
    to: '/library',
    label: 'Libraries',
    icon: LibraryMusicIcon,
    match: matchSection('/library'),
  },
  {
    key: 'storage',
    to: '/admin/storage',
    label: 'Storage',
    icon: CloudQueueIcon,
    match: matchSection('/admin/storage'),
  },
  {
    key: 'auth',
    to: '/admin/auth',
    label: 'Auth providers',
    icon: VpnKeyIcon,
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
