import React, { memo, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useDataProvider, useTranslate } from 'react-admin'
import clsx from 'clsx'
import { Button, ButtonBase, IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import DragIndicatorIcon from '@material-ui/icons/DragIndicator'
import EqualizerIcon from '@material-ui/icons/Equalizer'
import { openSaveQueueDialog, setEndless, setShuffle } from '../actions'
import { useIsBlocked } from '../blocked/useBlocked'
import { connectUi } from '../connect/reducer'
import {
  CloseIcon,
  RadioIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
} from '../shell/icons'
import subsonic from '../subsonic'
import { shellTokens } from '../themes/spotifyLayout'
import { BAR_HEIGHT } from './Bar'
import { clock } from './lines'
import { cycleRepeat, repeatOf } from './modes'
import SleepTimer from './SleepTimer'

// With the gap that sets it apart from the page.
export const SIDE_WIDTH = 336

const useStyles = makeStyles((theme) => ({
  root: {
    position: 'fixed',
    top: 8,
    right: 8,
    bottom: BAR_HEIGHT,
    width: SIDE_WIDTH - 8,
    borderRadius: 10,
    zIndex: 1100,
    display: 'flex',
    flexDirection: 'column',
    padding: '12px 12px 0 20px',
    boxSizing: 'border-box',
    background: shellTokens.card,
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    [theme.breakpoints.down('sm')]: {
      inset: 0,
      width: 'auto',
      borderRadius: 0,
      zIndex: 1310,
      padding:
        'calc(8px + env(safe-area-inset-top)) 12px env(safe-area-inset-bottom) 20px',
    },
  },
  head: { display: 'flex', alignItems: 'center', gap: 18 },
  tab: {
    fontSize: 17,
    fontWeight: 700,
    fontFamily: 'inherit',
    color: theme.palette.text.secondary,
    padding: '8px 0',
  },
  selected: { color: theme.palette.text.primary },
  close: { marginLeft: 'auto' },
  body: { flex: 1, minHeight: 0 },
  list: { height: '100%', overflowY: 'auto', scrollbarWidth: 'thin' },
  summary: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    fontSize: 13,
    color: theme.palette.text.secondary,
    padding: '6px 0',
  },
  count: { flex: 1 },
  mode: { color: theme.palette.text.secondary },
  modeOn: { color: theme.palette.primary.main },
  timer: {
    padding: 3,
    color: theme.palette.text.secondary,
    '& svg': { fontSize: 17 },
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    borderRadius: 8,
    '&:hover': { background: theme.palette.action.hover },
    '&:hover $remove': { opacity: 1 },
  },
  play: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    gap: 12,
    padding: '6px 0',
    justifyContent: 'flex-start',
    textAlign: 'left',
    fontFamily: 'inherit',
  },
  cover: { width: 40, height: 40, borderRadius: 4, objectFit: 'cover' },
  text: { flex: 1, minWidth: 0 },
  line: {
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: 13,
  },
  title: { fontWeight: 600 },
  dim: { color: theme.palette.text.secondary, fontSize: 12 },
  current: { color: theme.palette.primary.main },
  remove: {
    opacity: 0,
    padding: 4,
    '&:focus-visible': { opacity: 1 },
    // No hover on a touch screen, so it always shows.
    '@media (hover: none)': { opacity: 1 },
  },
  grip: {
    cursor: 'grab',
    color: theme.palette.text.secondary,
    // Native dragging needs a mouse.
    '@media (hover: none)': { display: 'none' },
  },
  foot: { padding: '8px 0 16px' },
}))

const QueueRow = ({
  classes,
  cover,
  title,
  artist,
  duration,
  current,
  onClick,
}) => (
  <ButtonBase className={classes.play} onClick={onClick} disabled={!onClick}>
    <img className={classes.cover} src={cover} alt="" loading="lazy" />
    <span className={classes.text}>
      <span
        className={clsx(
          classes.line,
          classes.title,
          current && classes.current,
        )}
      >
        {title}
      </span>
      <span className={clsx(classes.line, classes.dim)}>{artist}</span>
    </span>
    {current ? (
      <EqualizerIcon fontSize="small" className={classes.current} />
    ) : (
      <span className={classes.dim}>{duration ? clock(duration) : ''}</span>
    )}
  </ButtonBase>
)

const ModeButton = ({ label, on, Icon, disabled, onClick }) => {
  const classes = useStyles()
  const translate = useTranslate()
  return (
    <IconButton
      size="small"
      className={clsx(classes.mode, on && classes.modeOn)}
      aria-label={translate(label)}
      aria-pressed={!!on}
      title={translate(label)}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon style={{ fontSize: 17 }} />
    </IconButton>
  )
}

// A queue that repeats never comes to its end.
const EndlessButton = ({ on, repeats, onClick }) => (
  <ModeButton
    label="connect.endless"
    on={on}
    Icon={RadioIcon}
    disabled={repeats}
    onClick={onClick}
  />
)

export const LocalQueue = memo(({ onJump, onRemove, onClear, onMove }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const queue = useSelector((s) => s.player.queue)
  const uuid = useSelector((s) => s.player.current?.uuid)
  const mode = useSelector((s) => s.player.mode)
  const shuffled = useSelector((s) => !!s.player.shuffled)
  const endless = useSelector((s) => !!s.player.endless)
  const radio = useSelector((s) => !!s.player.current?.isRadio)
  const dragged = useRef(null)
  const isBlocked = useIsBlocked()
  const at = Math.max(
    0,
    queue.findIndex((item) => item.uuid === uuid),
  )
  const left = queue
    .slice(at)
    .reduce((sum, item) => sum + (item.duration || 0), 0)

  return (
    <div className={classes.list}>
      <div className={classes.summary}>
        <span className={classes.count}>
          {translate('connect.queueSummary', {
            at: at + 1,
            count: queue.length,
            minutes: Math.round(left / 60),
          })}
        </span>
        <SleepTimer className={classes.timer} onClassName={classes.modeOn} />
        {!radio && (
          <EndlessButton
            on={endless}
            repeats={repeatOf(mode) === 'all'}
            onClick={() => dispatch(setEndless(!endless))}
          />
        )}
        <ModeButton
          label="connect.shuffle"
          on={shuffled}
          Icon={ShuffleIcon}
          onClick={() => dispatch(setShuffle(!shuffled))}
        />
        <ModeButton
          label="connect.repeat"
          on={repeatOf(mode) !== 'off'}
          Icon={repeatOf(mode) === 'one' ? RepeatOneIcon : RepeatIcon}
          onClick={() => dispatch(cycleRepeat(mode))}
        />
      </div>
      {queue.map((item, i) => {
        const current = item.uuid === uuid
        return (
          <div
            key={item.uuid}
            className={classes.row}
            style={isBlocked(item.song) ? { opacity: 0.4 } : undefined}
            draggable
            onDragStart={() => (dragged.current = i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (dragged.current !== null) onMove(dragged.current, i)
              dragged.current = null
            }}
          >
            <QueueRow
              classes={classes}
              cover={item.cover}
              title={item.name}
              artist={item.singer}
              duration={item.duration}
              current={current}
              onClick={() => onJump(i)}
            />
            <IconButton
              className={classes.remove}
              aria-label={translate('ra.action.remove')}
              onClick={() => onRemove(item)}
            >
              <CloseIcon style={{ fontSize: 16 }} />
            </IconButton>
            <DragIndicatorIcon fontSize="small" className={classes.grip} />
          </div>
        )
      })}
      <div className={classes.foot}>
        <Button onClick={() => dispatch(openSaveQueueDialog())}>
          {translate('connect.saveQueue')}
        </Button>
        <Button onClick={onClear}>{translate('connect.clear')}</Button>
      </div>
    </div>
  )
})
LocalQueue.displayName = 'LocalQueue'

// Another device's or a session host's queue, reported as ids only. Without a callback, that
// change is not allowed.
export const RemoteQueue = memo((props) => {
  const { queue, index, onJump, onRemove, onMove } = props
  const { endless, repeats, onEndless } = props
  const classes = useStyles()
  const translate = useTranslate()
  const dataProvider = useDataProvider()
  const [songs, setSongs] = useState({})
  const dragged = useRef(null)
  // Every report brings a new array, mostly with the same ids.
  const key = queue.join()

  useEffect(() => {
    let stale = false
    const ids = [...new Set(key.split(','))]
    dataProvider
      .getMany('song', { ids })
      .then(({ data }) => {
        if (stale) return
        const found = new Map(data.map((s) => [s.id, s]))
        // null marks a song that did not come back.
        setSongs(
          Object.fromEntries(ids.map((id) => [id, found.get(id) || null])),
        )
      })
      .catch(() => {}) // The rows stay blank but can still be picked.
    return () => {
      stale = true
    }
  }, [key, dataProvider])

  return (
    <div className={classes.list}>
      {endless !== undefined && (
        <div className={classes.summary}>
          <span className={classes.count} />
          <EndlessButton on={endless} repeats={repeats} onClick={onEndless} />
        </div>
      )}
      {queue.map((id, i) => {
        const song = songs[id]
        return (
          // The same song can be queued twice.
          <div
            key={`${i}-${id}`}
            className={classes.row}
            draggable={!!onMove}
            onDragStart={() => (dragged.current = i)}
            onDragOver={(e) => onMove && e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const from = dragged.current
              dragged.current = null
              if (onMove && from !== null && from !== i) onMove(from, i)
            }}
          >
            <QueueRow
              classes={classes}
              cover={
                song
                  ? subsonic.getCoverArtUrl(
                      { id, updatedAt: song.updatedAt, album: song.album },
                      300,
                    )
                  : undefined
              }
              title={
                song === null ? translate('connect.unavailable') : song?.title
              }
              artist={song?.artist}
              duration={song?.duration}
              current={i === index}
              onClick={onJump && (() => onJump(i))}
            />
            {onRemove && i !== index && (
              <IconButton
                className={classes.remove}
                aria-label={translate('ra.action.remove')}
                onClick={() => onRemove(i)}
              >
                <CloseIcon style={{ fontSize: 16 }} />
              </IconButton>
            )}
            {onMove && (
              <DragIndicatorIcon fontSize="small" className={classes.grip} />
            )}
          </div>
        )
      })}
    </div>
  )
})
RemoteQueue.displayName = 'RemoteQueue'

// The docked panel: the queue and the lyrics as two tabs.
const SidePanel = ({ lyrics, queue }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const side = useSelector((s) => s.connect.side)
  const show = queue ? side : 'lyrics'
  const tab = (name) => (
    <ButtonBase
      className={clsx(classes.tab, show === name && classes.selected)}
      aria-pressed={show === name}
      onClick={() => dispatch(connectUi({ side: name }))}
    >
      {translate(`connect.${name}`)}
    </ButtonBase>
  )
  return (
    <aside className={classes.root} data-testid="side-panel">
      <div className={classes.head}>
        {queue && tab('queue')}
        {tab('lyrics')}
        <IconButton
          size="small"
          className={classes.close}
          aria-label={translate('ra.action.close')}
          onClick={() => dispatch(connectUi({ side: null }))}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </div>
      <div className={classes.body}>
        {show === 'queue' ? queue : lyrics}
      </div>
    </aside>
  )
}

export default SidePanel
