import React, { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useGetOne, useTranslate } from 'react-admin'
import { IconButton } from '@material-ui/core'
import {
  ThemeProvider,
  createMuiTheme,
  makeStyles,
} from '@material-ui/core/styles'
import FavoriteIcon from '@material-ui/icons/Favorite'
import { useSleepTimer } from './useSleepTimer'
import { useToggleLove } from '../common'
import config from '../config'
import { getAccentColor } from '../layout/layoutPreference'
import spotifyTheme from '../themes/spotifyLayout'
import { HeartIcon } from '../shell/icons'
import subsonic from '../subsonic'
import Bar from './Bar'
import FullScreen from './FullScreen'
import Lyrics from './Lyrics'
import { setShuffle } from '../actions'
import { cycleRepeat, repeatOf } from './modes'
import SidePanel, { LocalQueue } from './SidePanel'
import SleepTimer from './SleepTimer'
import { toGain, toPosition } from './volume'

const useStyles = makeStyles((theme) => ({
  '@global': {
    // The old player stays as the engine, out of sight.
    '.react-jinke-music-player-main .music-player-panel, .react-jinke-music-player-main .audio-lists-panel, .react-jinke-music-player-main .music-player-lyric, .react-jinke-music-player-mobile, .react-jinke-music-player-main .react-jinke-music-player, .react-jinke-music-player-main .music-player':
      { display: 'none !important' },
  },
  tool: {
    padding: 6,
    color: theme.palette.text.secondary,
    '&[aria-pressed="true"]': { color: theme.palette.primary.main },
  },
}))

const useTick = (ms) => {
  const [, set] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => set((n) => n + 1), ms)
    return () => clearInterval(timer)
  }, [ms])
}

const Heart = ({ id }) => {
  const translate = useTranslate()
  const { data } = useGetOne('song', id)
  const [toggle, loading] = useToggleLove('song', data)
  if (!config.enableFavourites) return null
  return (
    <IconButton
      size="small"
      color={data?.starred ? 'primary' : 'inherit'}
      aria-label={translate('connect.favourite')}
      aria-pressed={!!data?.starred}
      disabled={loading || !data}
      onClick={toggle}
    >
      {data?.starred ? (
        <FavoriteIcon fontSize="small" />
      ) : (
        <HeartIcon fontSize="small" />
      )}
    </IconButton>
  )
}

// `playerRef` is the old player, asked to change the queue it owns.
const LocalPlayer = ({ audioInstance: audio, playerRef }) => {
  const classes = useStyles()
  useTick(250)
  const dispatch = useDispatch()
  const player = useSelector((s) => s.player)
  const { side, fullscreen } = useSelector((s) => s.connect)
  const queueActions = useMemo(() => {
    const drop = (key) =>
      playerRef.current?.onDeleteAudioLists(key)({ stopPropagation() {} })
    return {
      onJump: (i) => audio?.playByIndex(i),
      onRemove: (item) => {
        // The old player has its own keys, and clears everything without one.
        const key = playerRef.current?.state.audioLists.find(
          (a) => a.uuid === item.uuid,
        )?.__PLAYER_KEY__
        if (key) drop(key)
      },
      onClear: () => drop(),
      onMove: (oldIndex, newIndex) =>
        playerRef.current?.onAudioListsSortEnd({ oldIndex, newIndex }),
    }
  }, [audio, playerRef])
  const current = player.current?.uuid
    ? player.current
    : player.queue[Math.max(0, player.savedPlayIndex || 0)]
  useSleepTimer(audio, current?.duration)
  if (!audio || !current) return null

  const song = current.song || {}
  const radio = current.isRadio
  const id = radio ? undefined : current.trackId
  const position = audio.currentTime || 0
  const duration = radio ? 0 : current.duration || audio.duration || 0
  const seek = (s) => {
    audio.currentTime = s
  }
  const transport = {
    playing: !audio.paused,
    onToggle: () => audio.togglePlay(),
    onPrev: () => audio.playPrev(),
    onNext: () => audio.playNext(),
    shuffle: !!player.shuffled,
    onShuffle: () => dispatch(setShuffle(!player.shuffled)),
    repeat: repeatOf(player.mode),
    onRepeat: () => dispatch(cycleRepeat(player.mode)),
  }
  const lyrics = (large) => (
    <Lyrics
      key={id}
      songId={id}
      position={position}
      onSeek={seek}
      large={large}
    />
  )
  const title = current.name || song.title
  const artist = current.singer || song.artist
  const at = player.queue.findIndex((item) => item.uuid === current.uuid)
  const next = player.queue[at + 1]?.name
  const heart = id && <Heart key={id} id={id} />

  return (
    <>
      <Bar
        {...transport}
        cover={current.cover}
        title={title}
        titleTo={song.albumId && `/album/${song.albumId}/show`}
        artist={artist}
        artistTo={song.artistId && `/artist/${song.artistId}/show`}
        heart={heart}
        timer={<SleepTimer className={classes.tool} />}
        position={position}
        duration={duration}
        onSeek={seek}
        seekDisabled={radio}
        volume={audio.muted ? 0 : toPosition(audio.volume)}
        onVolume={(v) => {
          audio.muted = false
          audio.volume = toGain(v)
        }}
      />
      {side && (
        <SidePanel
          lyrics={lyrics(false)}
          queue={<LocalQueue {...queueActions} />}
        />
      )}
      {fullscreen && (
        <FullScreen
          cover={
            id
              ? subsonic.getCoverArtUrl({ id, album: true }, 800)
              : current.cover
          }
          title={title}
          artist={artist}
          album={song.album}
          albumTo={song.albumId && `/album/${song.albumId}/show`}
          next={next}
          heart={heart}
          timer={<SleepTimer />}
          lyrics={lyrics(true)}
          progress={{ position, duration, onSeek: seek }}
          transport={transport}
        />
      )}
    </>
  )
}

// It sits inside the old player's theme, so it brings the layout's own.
const Themed = (props) => {
  const theme = useMemo(
    () => createMuiTheme(spotifyTheme(getAccentColor())),
    [],
  )
  return (
    <ThemeProvider theme={theme}>
      <LocalPlayer {...props} />
    </ThemeProvider>
  )
}

export default Themed
