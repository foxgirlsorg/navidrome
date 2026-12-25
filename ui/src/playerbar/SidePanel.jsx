import React, { memo, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { Button, ButtonBase, IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import DragIndicatorIcon from '@material-ui/icons/DragIndicator'
import EqualizerIcon from '@material-ui/icons/Equalizer'
import { openSaveQueueDialog } from '../actions'
import { useIsBlocked } from '../blocked/useBlocked'
import { connectUi } from '../connect/reducer'
import {
  CloseIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
} from '../shell/icons'
import { BAR_HEIGHT } from './Bar'
import { clock } from './lines'
import { cycleRepeat, repeatOf, toggleShuffle } from './modes'

export const SIDE_WIDTH = 340

const useStyles = makeStyles((theme) => ({
  root: {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: BAR_HEIGHT,
    width: SIDE_WIDTH,
    zIndex: 1100,
    display: 'flex',
    flexDirection: 'column',
    padding: '12px 12px 0 20px',
    boxSizing: 'border-box',
    background: theme.palette.background.paper,
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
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
  modeOn: { color: theme.palette.text.primary },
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
  cover: { width: 38, height: 38, borderRadius: 4, objectFit: 'cover' },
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
  remove: { opacity: 0, padding: 4, '&:focus-visible': { opacity: 1 } },
  grip: { cursor: 'grab', color: theme.palette.text.secondary },
  foot: { padding: '8px 0 16px' },
}))

const Queue = memo(({ classes, onJump, onRemove, onClear, onMove }) => {
  const translate = useTranslate()
  const dispatch = useDispatch()
  const queue = useSelector((s) => s.player.queue)
  const uuid = useSelector((s) => s.player.current?.uuid)
  const mode = useSelector((s) => s.player.mode)
  const dragged = useRef(null)
  const isBlocked = useIsBlocked()
  const toggle = (label, on, action, Icon) => (
    <IconButton
      size="small"
      className={clsx(classes.mode, on && classes.modeOn)}
      aria-label={translate(label)}
      aria-pressed={!!on}
      onClick={() => dispatch(action(mode))}
    >
      <Icon style={{ fontSize: 17 }} />
    </IconButton>
  )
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
        {toggle(
          'connect.shuffle',
          mode === 'shufflePlay',
          toggleShuffle,
          ShuffleIcon,
        )}
        {toggle(
          'connect.repeat',
          repeatOf(mode),
          cycleRepeat,
          repeatOf(mode) === 'one' ? RepeatOneIcon : RepeatIcon,
        )}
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
            <ButtonBase className={classes.play} onClick={() => onJump(i)}>
              <img
                className={classes.cover}
                src={item.cover}
                alt=""
                loading="lazy"
              />
              <span className={classes.text}>
                <span
                  className={clsx(
                    classes.line,
                    classes.title,
                    current && classes.current,
                  )}
                >
                  {item.name}
                </span>
                <span className={clsx(classes.line, classes.dim)}>
                  {item.singer}
                </span>
              </span>
              {current ? (
                <EqualizerIcon fontSize="small" className={classes.current} />
              ) : (
                <span className={classes.dim}>
                  {item.duration ? clock(item.duration) : ''}
                </span>
              )}
            </ButtonBase>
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
Queue.displayName = 'Queue'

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
        {show === 'queue' ? <Queue classes={classes} {...queue} /> : lyrics}
      </div>
    </aside>
  )
}

export default SidePanel
