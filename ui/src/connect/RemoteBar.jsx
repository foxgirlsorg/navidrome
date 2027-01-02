import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNotify, useTranslate } from 'react-admin'
import { Button, IconButton, Slider, Typography } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import DevicesIcon from '@material-ui/icons/Devices'
import PauseIcon from '@material-ui/icons/Pause'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
import SkipNextIcon from '@material-ui/icons/SkipNext'
import SkipPreviousIcon from '@material-ui/icons/SkipPrevious'
import subsonic from '../subsonic'
import { formatDuration } from '../utils'
import { sendCommand } from './client'
import { isOn, nextShuffle, positionNow, shownQueue } from './logic'
import { connectUi } from './reducer'
import { numbered } from './shared'
import Bar from '../playerbar/Bar'
import Lyrics from '../playerbar/Lyrics'
import SidePanel, { RemoteQueue } from '../playerbar/SidePanel'
import FullScreen from '../playerbar/FullScreen'
import { nextRepeat } from '../playerbar/modes'
import { usePlayerBar } from '../playerbar/usePlayerBar'

const useStyles = makeStyles((theme) => ({
  '@global': {
    // The local player steps aside for the remote one.
    '.react-jinke-music-player-main .music-player-panel, .react-jinke-music-player-main .react-jinke-music-player-mobile, .react-jinke-music-player-main .react-jinke-music-player':
      { display: 'none !important' },
  },
  bar: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    height: 84,
    zIndex: 1200,
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    padding: theme.spacing(0, 2),
    boxSizing: 'border-box',
    background: theme.palette.background.paper,
    color: theme.palette.text.primary,
    borderTop: `1px solid ${theme.palette.divider}`,
    [theme.breakpoints.down('sm')]: {
      bottom: 56,
      height: 72,
      gap: theme.spacing(1),
      padding: theme.spacing(0, 1),
    },
  },
  cover: { width: 52, height: 52, borderRadius: 8, objectFit: 'cover' },
  text: { flex: 1, minWidth: 0 },
  where: { color: theme.palette.primary.main },
  extra: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    width: 320,
    [theme.breakpoints.down('sm')]: { display: 'none' },
  },
}))

// With both, `remote` follows the host of `session`, who is then the one to control.
const RemoteBar = ({ remote, session, playing, onListen }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const notify = useNotify()
  const dispatch = useDispatch()
  const connect = useSelector((s) => s.connect)
  const { active, receivedAt, shared } = connect
  const state = session ? session.state : remote.state
  const age = session ? session.age : remote.age
  const [now, setNow] = useState(Date.now())
  const [drag, setDrag] = useState(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])

  const target = session ? 'session' : remote.id
  const send = (command, to = target) =>
    sendCommand(to, numbered(connect, to, command)).catch(() =>
      notify('connect.unreachable', 'warning'),
    )
  const setVolume = (v) => send({ action: 'volume', volume: v }, remote.id)
  const canControl = !session || session.guestControl
  const canEdit = !!state?.edit && (!session || session.guestQueue)
  const canJump = session ? canControl && !!state?.jump : true
  const on = isOn(state)
  const { queue, keys, index, from } = useMemo(
    () => shownQueue({ active, shared }, session || remote),
    [active, remote, session, shared],
  )
  // How the other device finds a row of the part that is shown.
  const rowAt = (i) => ({
    index: (from || 0) + i,
    entry: keys?.[i],
    songId: queue[i],
  })
  // Behind a ref, so the memoized queue does not redraw with every tick.
  const jumpRef = useRef()
  jumpRef.current = (i) =>
    send(
      state.jump
        ? { action: 'jump', ...rowAt(i) }
        : {
            action: 'transfer',
            queue,
            index: i,
            position: 0,
            playing: true,
            shuffle: state.shuffle,
            repeat: state.repeat,
          },
    )
  const onJump = useCallback((i) => jumpRef.current(i), [])
  const editRef = useRef()
  editRef.current = (action, i, to) =>
    send({ action, ...rowAt(i), ...(to >= 0 && { to: (from || 0) + to }) })
  const onRemove = useCallback((i) => editRef.current('remove', i), [])
  const onMove = useCallback((i, to) => editRef.current('move', i, to), [])
  // Missing where it cannot be changed, as in a session.
  const endless = session ? undefined : state?.endless
  const endlessRef = useRef()
  endlessRef.current = () => send({ action: 'endless', endless: !endless })
  const onEndless = useCallback(() => endlessRef.current(), [])
  const position = drag ?? positionNow(state, age, receivedAt, now)
  const playerBar = usePlayerBar()
  const { side, fullscreen } = connect
  const where = remote
    ? translate('connect.playingOn', { device: remote.name })
    : translate('connect.inSession', { user: session.host })

  if (playerBar) {
    const seek = (s) => send({ action: 'seek', position: s })
    const transport = {
      playing: on,
      disabled: !canControl || !state,
      onToggle: () => send({ action: on ? 'pause' : 'play' }),
      onPrev: () => send({ action: 'prev' }),
      onNext: () => send({ action: 'next' }),
      ...(!session &&
        state?.shuffle !== undefined && {
          shuffle: state.shuffle,
          smart: state.smart,
          onShuffle: () => send(nextShuffle(state)),
          repeat: state.repeat,
          onRepeat: () =>
            send({ action: 'repeat', repeat: nextRepeat(state.repeat) }),
        }),
    }
    const hasQueue = queue.length > 0
    const title = state?.title || translate('connect.waiting')
    const cover = (size) =>
      state?.songId &&
      subsonic.getCoverArtUrl({ id: state.songId, album: true }, size)
    const lyrics = (large) => (
      <Lyrics
        key={state?.songId}
        songId={state?.songId}
        position={position}
        onSeek={canControl ? seek : undefined}
        large={large}
      />
    )
    return (
      <>
        <Bar
          {...transport}
          cover={cover(300)}
          title={title}
          artist={state?.artist}
          where={where}
          noQueue={!hasQueue}
          position={position}
          duration={state?.duration || 0}
          onSeek={seek}
          volume={remote?.state?.volume ?? state?.volume ?? 1}
          onVolume={remote ? setVolume : undefined}
          extra={
            session &&
            !remote &&
            state?.playing &&
            !playing && (
              <Button variant="contained" color="primary" onClick={onListen}>
                {translate('connect.listen')}
              </Button>
            )
          }
        />
        {side && (
          <SidePanel
            lyrics={lyrics(false)}
            queue={
              hasQueue && (
                <RemoteQueue
                  key={target}
                  queue={queue}
                  index={index}
                  onJump={canJump ? onJump : undefined}
                  onRemove={canEdit ? onRemove : undefined}
                  onMove={canEdit ? onMove : undefined}
                  endless={endless}
                  repeats={state?.repeat === 'all'}
                  onEndless={onEndless}
                />
              )
            }
          />
        )}
        {fullscreen && (
          <FullScreen
            cover={cover(800)}
            title={title}
            artist={state?.artist}
            noQueue={!hasQueue}
            lyrics={lyrics(true)}
            progress={{
              position,
              duration: state?.duration || 0,
              onSeek: seek,
              disabled: transport.disabled,
            }}
            transport={transport}
          />
        )}
      </>
    )
  }

  return (
    <div className={classes.bar} data-testid="connect-bar">
      {state?.coverArt && (
        <img
          className={classes.cover}
          alt=""
          src={subsonic.getCoverArtUrl({ id: state.songId, album: true }, 80)}
        />
      )}
      <div className={classes.text}>
        <Typography variant="body2" noWrap>
          {state?.title || translate('connect.waiting')}
        </Typography>
        <Typography
          variant="caption"
          color="textSecondary"
          noWrap
          component="div"
        >
          {state?.artist}
        </Typography>
        <Typography
          variant="caption"
          className={classes.where}
          noWrap
          component="div"
        >
          {where}
        </Typography>
      </div>
      {session && !remote && state?.playing && !playing && (
        <Button variant="contained" color="primary" onClick={onListen}>
          {translate('connect.listen')}
        </Button>
      )}
      {canControl && state && (
        <div>
          <IconButton
            aria-label={translate('player.previousTrackText')}
            onClick={() => send({ action: 'prev' })}
          >
            <SkipPreviousIcon />
          </IconButton>
          <IconButton
            aria-label={translate(
              on ? 'player.clickToPauseText' : 'player.clickToPlayText',
            )}
            onClick={() => send({ action: on ? 'pause' : 'play' })}
          >
            {on ? <PauseIcon /> : <PlayArrowIcon />}
          </IconButton>
          <IconButton
            aria-label={translate('player.nextTrackText')}
            onClick={() => send({ action: 'next' })}
          >
            <SkipNextIcon />
          </IconButton>
        </div>
      )}
      {state && (
        <div className={classes.extra}>
          <Typography variant="caption">{formatDuration(position)}</Typography>
          <Slider
            aria-label={translate('connect.seek')}
            min={0}
            max={state.duration || 1}
            value={position}
            disabled={!canControl}
            onChange={(_, v) => setDrag(v)}
            onChangeCommitted={(_, v) => {
              send({ action: 'seek', position: v })
              setDrag(null)
            }}
          />
          <Typography variant="caption">
            {formatDuration(state.duration)}
          </Typography>
          {remote && (
            <Slider
              key={remote.id}
              aria-label={translate('connect.volume')}
              min={0}
              max={1}
              step={0.01}
              defaultValue={remote.state?.volume ?? 1}
              style={{ width: 80, flexShrink: 0 }}
              onChangeCommitted={(_, v) => setVolume(v)}
            />
          )}
        </div>
      )}
      <IconButton
        aria-label={translate('connect.title')}
        onClick={() => dispatch(connectUi({ panelOpen: true }))}
      >
        <DevicesIcon />
      </IconButton>
    </div>
  )
}

export default RemoteBar
