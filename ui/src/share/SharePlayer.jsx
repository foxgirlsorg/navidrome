import ReactJkMusicPlayer from 'navidrome-music-player'
import { useCallback, useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import config, { shareInfo } from '../config'
import {
  baseUrl,
  shareCoverUrl,
  shareDownloadUrl,
  shareStreamUrl,
} from '../utils'
import VolumeControl from './VolumeControl'

import { makeStyles } from '@material-ui/core/styles'

// How long the download button stays inert after a click. The browser needs a
// moment to show its own download UI; until then the page looks unresponsive.
export const DOWNLOAD_FEEDBACK_MS = 5000

const VOLUME_KEY = 'shareVolume'
const DEFAULT_ACCENT = '#1ed760'

// Same lookup as Login.jsx: an uploaded branding asset, if any
const brandingAsset = (slot) =>
  config.brandingAssets && config.brandingAssets[slot]
    ? baseUrl('/app/' + config.brandingAssets[slot])
    : ''

// Page and player share one surface: the custom colour, with the uploaded
// image covering it when there is one
const surface = {
  backgroundColor: (props) => props.bgColor || undefined,
  backgroundImage: (props) => props.bgImage || undefined,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
}

const useStyle = makeStyles({
  page: {
    ...surface,
    position: 'relative',
    height: '100%',
  },
  text: {
    position: 'fixed',
    left: 0,
    right: 0,
    zIndex: 1,
    margin: 0,
    padding: '0 16px',
    textAlign: 'center',
    pointerEvents: 'none',
    color: '#fff',
    '@media (prefers-color-scheme: light)': { color: '#222' },
  },
  heading: {
    top: 12,
    fontSize: 20,
    lineHeight: 1.3,
    fontWeight: 600,
  },
  footer: {
    bottom: 8,
    fontSize: 12,
    lineHeight: 1.4,
    opacity: 0.6,
  },
  player: {
    '& .react-jinke-music-player-mobile, & .react-jinke-music-player-main':
      surface,
    // Leave room for the heading and footer so they never sit on the player
    '& .react-jinke-music-player-mobile': {
      boxSizing: 'border-box',
      paddingTop: (props) => (props.heading ? 44 : undefined),
      paddingBottom: (props) => (props.footer ? 28 : undefined),
    },
    '& .react-jinke-music-player-mobile-cover': {
      display: (props) => props.hideCover && 'none',
    },
    // Accent: the player's progress and play highlights, and the volume slider
    '& .rc-slider-track': {
      backgroundColor: 'var(--share-accent, ' + DEFAULT_ACCENT + ')',
    },
    '& .rc-slider-handle': {
      borderColor: 'var(--share-accent, ' + DEFAULT_ACCENT + ')',
    },
    '& .music-player-panel .playing, & .music-player-panel .playing .audio-name':
      {
        color: 'var(--share-accent, ' + DEFAULT_ACCENT + ')',
      },
    '& .group .next-audio': {
      pointerEvents: (props) => props.single && 'none',
      opacity: (props) => props.single && 0.65,
    },
    '& .group.audio-download': {
      pointerEvents: (props) => props.downloading && 'none',
      opacity: (props) => props.downloading && 0.65,
    },
    // Free space goes evenly around the volume and icon rows, so the volume
    // row sits halfway between the play buttons and the icons
    '& .react-jinke-music-player-mobile-toggle': {
      flexGrow: 0,
      paddingBottom: 0,
    },
    '& .react-jinke-music-player-mobile-operation': {
      display: 'flex',
      flexDirection: 'column',
    },
    '& .react-jinke-music-player-mobile-operation .items': {
      flex: '1 1 auto',
      flexWrap: 'wrap',
      alignContent: 'space-evenly',
    },
    '@media (min-width: 768px)': {
      '& .react-jinke-music-player-mobile > div:not(.react-jinke-music-player-mobile-cover)':
        {
          width: 768,
          margin: 'auto',
        },
    },
  },
})

const SharePlayer = () => {
  const [downloading, setDownloading] = useState(false)
  // A saved 0 also falls back, so a returning visitor never gets a silent page
  const [initialVolume] = useState(
    () =>
      Number(localStorage.getItem(VOLUME_KEY)) || config.defaultUIVolume / 100,
  )
  const timer = useRef(null)
  const player = useRef(null)
  const style = config.shareStyle || {}
  const accent = style.accent || DEFAULT_ACCENT
  const bgColor = style.background || ''
  const bgImage = bgColor ? '' : brandingAsset('share_background')
  const classes = useStyle({
    single: shareInfo?.tracks.length === 1,
    downloading,
    hideCover: Boolean(style.hideCover),
    heading: Boolean(style.heading),
    footer: Boolean(style.footer),
    bgColor,
    bgImage: bgImage && `url("${bgImage}")`,
  })

  useEffect(() => () => clearTimeout(timer.current), [])
  // The player renders outside this wrapper, so the accent goes on the root
  useEffect(() => {
    document.documentElement.style.setProperty('--share-accent', accent)
  }, [accent])

  const list = shareInfo?.tracks.map((s) => {
    return {
      name: s.title,
      musicSrc: shareStreamUrl(s.id),
      cover: shareCoverUrl(s.id, true),
      singer: s.artist,
      duration: s.duration,
    }
  })
  // An anchor, not a navigation: the service worker's NavigationRoute would
  // intercept the streamed archive and fail it.
  const customDownloader = useCallback(() => {
    const link = document.createElement('a')
    link.href = shareDownloadUrl(shareInfo?.id)
    link.download = ''
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    setDownloading(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => setDownloading(false),
      DOWNLOAD_FEEDBACK_MS,
    )
  }, [])
  // Not audio.volume: the player would keep a stale volume and restore it after a pause
  const setVolume = useCallback((volume) => {
    player.current?.setAudioVolume(volume)
    try {
      localStorage.setItem(VOLUME_KEY, volume)
    } catch (err) {
      // Ignore write errors
    }
  }, [])
  const setMuted = useCallback((muted) => {
    if (player.current) player.current.audio.muted = muted
  }, [])
  const options = {
    audioLists: list,
    mode: 'full',
    toggleMode: false,
    mobileMediaQuery: '',
    showDownload: shareInfo?.downloadable && config.enableDownloads,
    showReload: false,
    showMediaSession: true,
    theme: 'auto',
    showThemeSwitch: false,
    restartCurrentOnPrev: true,
    remove: false,
    spaceBar: true,
    defaultVolume: initialVolume,
    volumeFade: { fadeIn: 200, fadeOut: 200 },
    sortableOptions: { delay: 200, delayOnTouchOnly: true },
    extendsContent: (
      <VolumeControl
        initialVolume={initialVolume}
        onVolumeChange={setVolume}
        onMutedChange={setMuted}
      />
    ),
  }
  return (
    <div className={classes.page} style={{ '--share-accent': accent }}>
      {style.heading && (
        <h1 className={clsx(classes.text, classes.heading)}>{style.heading}</h1>
      )}
      <ReactJkMusicPlayer
        {...options}
        ref={player}
        className={classes.player}
        customDownloader={customDownloader}
      />
      {style.footer && (
        <p className={clsx(classes.text, classes.footer)}>{style.footer}</p>
      )}
    </div>
  )
}

export default SharePlayer
