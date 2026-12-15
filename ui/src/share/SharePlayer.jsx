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
export const DEFAULT_ACCENT = '#1ed760'

const VOLUME_KEY = 'shareVolume'
const LOGO_HEIGHT = 40
const LOGO_TOP = 12
// Space the logo takes above the heading; the heading sits below it
const LOGO_BLOCK = LOGO_TOP + LOGO_HEIGHT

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

// Room the player leaves above its cover for the logo and heading
const topSpace = (props) => {
  const space = (props.logo ? LOGO_BLOCK + 8 : 0) + (props.heading ? 44 : 0)
  return space || undefined
}

const useStyle = makeStyles({
  page: {
    ...surface,
    position: 'relative',
    height: '100%',
  },
  logo: {
    position: 'fixed',
    top: LOGO_TOP,
    left: '50%',
    transform: 'translateX(-50%)',
    height: LOGO_HEIGHT,
    maxWidth: '60%',
    objectFit: 'contain',
    zIndex: 1,
    pointerEvents: 'none',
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
    top: (props) => (props.logo ? LOGO_BLOCK + 8 : 12),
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
    // Leave room for the logo, heading and footer so they never sit on the player
    '& .react-jinke-music-player-mobile': {
      boxSizing: 'border-box',
      paddingTop: topSpace,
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

// The share page's look, without audio or network: the admin preview renders
// it with sample data. `style` has the shape of config.shareStyle.
export const SharePlayerView = ({
  style = {},
  bgImage = '',
  logoUrl = '',
  tracks,
  options,
  playerRef,
  single = false,
  downloading = false,
  customDownloader,
}) => {
  const accent = style.accent || DEFAULT_ACCENT
  const bgColor = style.background || ''
  const classes = useStyle({
    single,
    downloading,
    hideCover: Boolean(style.hideCover),
    heading: Boolean(style.heading),
    footer: Boolean(style.footer),
    logo: Boolean(logoUrl),
    bgColor,
    bgImage: !bgColor && bgImage ? `url("${bgImage}")` : '',
  })

  return (
    <div className={classes.page} style={{ '--share-accent': accent }}>
      {logoUrl && <img src={logoUrl} alt="" className={classes.logo} />}
      {style.heading && (
        <h1 className={clsx(classes.text, classes.heading)}>{style.heading}</h1>
      )}
      <ReactJkMusicPlayer
        {...options}
        audioLists={tracks}
        ref={playerRef}
        className={classes.player}
        customDownloader={customDownloader}
      />
      {style.footer && (
        <p className={clsx(classes.text, classes.footer)}>{style.footer}</p>
      )}
    </div>
  )
}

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
  const css = style.css

  useEffect(() => () => clearTimeout(timer.current), [])
  // The player renders outside this wrapper, so the accent goes on the root
  useEffect(() => {
    document.documentElement.style.setProperty('--share-accent', accent)
  }, [accent])
  // Admin-written stylesheet, kept out of the React tree so its text is verbatim
  useEffect(() => {
    if (!css) return
    const styleEl = document.createElement('style')
    styleEl.textContent = css
    document.head.appendChild(styleEl)
    return () => styleEl.remove()
  }, [css])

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
    <SharePlayerView
      style={style}
      bgImage={brandingAsset('share_background')}
      logoUrl={brandingAsset('share_logo')}
      tracks={list}
      options={options}
      playerRef={player}
      single={shareInfo?.tracks.length === 1}
      downloading={downloading}
      customDownloader={customDownloader}
    />
  )
}

export default SharePlayer
