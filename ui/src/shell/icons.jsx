import React from 'react'
import { SvgIcon } from '@material-ui/core'

// Lucide outlines (ISC licence), drawn with 2px strokes.
const outline = (children) => {
  const Icon = (props) => (
    <SvgIcon {...props}>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </SvgIcon>
  )
  return Icon
}

export const HomeIcon = outline(
  <>
    <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
    <path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6a2 2 0 0 1 .7 1.5v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </>,
)
export const AlbumIcon = outline(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M6 12c0-1.7.7-3.2 1.8-4.2M18 12c0 1.7-.7 3.2-1.8 4.2" />
    <circle cx="12" cy="12" r="2" />
  </>,
)
export const ArtistIcon = outline(
  <>
    <circle cx="12" cy="8" r="5" />
    <path d="M20 21a8 8 0 0 0-16 0" />
  </>,
)
export const SongIcon = outline(
  <path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3" />,
)
export const HeartIcon = outline(
  <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" />,
)
export const RadioIcon = outline(
  <>
    <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5M19.1 4.9C23 8.8 23 15.1 19.1 19" />
    <circle cx="12" cy="12" r="2" />
  </>,
)
export const ShareIcon = outline(
  <>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </>,
)
export const PlaylistIcon = outline(
  <>
    <path d="M21 15V6M12 12H3M16 6H3M12 18H3" />
    <circle cx="18.5" cy="15.5" r="2.5" />
  </>,
)
export const PlusIcon = outline(<path d="M5 12h14M12 5v14" />)
export const SettingsIcon = outline(
  <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4" />,
)
export const DashboardIcon = outline(
  <>
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </>,
)
export const StatsIcon = outline(
  <path d="M3 3v18h18M8 17v-4M13 17V8M18 17V5" />,
)
export const UsersIcon = outline(
  <>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
  </>,
)
export const LibraryIcon = outline(
  <path d="m16 6 4 14M12 6v14M8 8v12M4 4v16" />,
)
export const CloudIcon = outline(
  <path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z" />,
)
export const KeyIcon = outline(
  <>
    <circle cx="7.5" cy="15.5" r="5.5" />
    <path d="m11.4 11.6 9.6-9.6M15.5 7.5l3 3L22 7l-3-3" />
  </>,
)
export const PaletteIcon = outline(
  <>
    <path d="M12 2a10 10 0 0 0 0 20c.9 0 1.6-.7 1.6-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1a1.6 1.6 0 0 1 1.7-1.7h2c3 0 5.5-2.5 5.5-5.6C22 6 17.5 2 12 2z" />
    <path d="M13.5 6.5h.01M17.5 10.5h.01M8.5 7.5h.01M6.5 12.5h.01" />
  </>,
)
export const PluginIcon = outline(
  <path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />,
)
export const BackIcon = outline(<path d="m12 19-7-7 7-7M19 12H5" />)
export const ShuffleIcon = outline(
  <path d="m18 14 4 4-4 4M18 2l4 4-4 4M2 18h2c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22M2 6h2c1.5 0 2.9.9 3.6 2.2M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />,
)
// The shuffle arrows with a spark in place of one tail.
export const SmartShuffleIcon = outline(
  <>
    <path d="m18 14 4 4-4 4M18 2l4 4-4 4M2 18h2c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
    <path d="M5 2v6M2 5h6" />
  </>,
)
export const RepeatIcon = outline(
  <path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3" />,
)
export const RepeatOneIcon = outline(
  <path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3M11 10h1v4" />,
)
export const MicIcon = outline(
  <>
    <path d="m11 7.601-5.994 8.19a1 1 0 0 0 .1 1.298l.817.818a1 1 0 0 0 1.314.087L15.09 12M16.5 21.174C15.5 20.5 14.372 20 13 20c-2.058 0-3.928 2.356-6 2-2.072-.356-2.775-3.369-1.5-4.5" />
    <circle cx="16" cy="7" r="5" />
  </>,
)
export const QueueIcon = outline(
  <path d="M16 12H3M16 6H3M11 18H3M16 14v7l5-3.500z" />,
)
export const VolumeIcon = outline(
  <path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />,
)
export const MuteIcon = outline(
  <path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6" />,
)
export const DevicesIcon = outline(
  <path d="M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8M10 19v-3.96M7 19h5M18 12h2a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z" />,
)
export const MaximizeIcon = outline(
  <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />,
)
export const MinimizeIcon = outline(
  <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />,
)
export const CloseIcon = outline(<path d="M18 6 6 18M6 6l12 12" />)
export const SearchIcon = outline(
  <>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </>,
)
export const TimerIcon = outline(
  <>
    <circle cx="12" cy="14" r="8" />
    <path d="M12 14l3-3M10 2h4" />
  </>,
)
export const ChevronDownIcon = outline(<path d="m6 9 6 6 6-6" />)
