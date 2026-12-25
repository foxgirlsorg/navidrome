import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslate } from 'react-admin'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { IconButton, Slider } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import {
  DevicesIcon,
  MaximizeIcon,
  MicIcon,
  MuteIcon,
  QueueIcon,
  VolumeIcon,
} from '../shell/icons'
import { connectUi } from '../connect/reducer'
import { Progress, Transport } from './Controls'

export const BAR_HEIGHT = 84

const useStyles = makeStyles((theme) => ({
  bar: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    height: BAR_HEIGHT,
    zIndex: 1200,
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 4fr) minmax(0, 3fr)',
    alignItems: 'center',
    gap: 16,
    padding: '0 16px',
    boxSizing: 'border-box',
    overflow: 'hidden',
    isolation: 'isolate',
    background: theme.palette.background.paper,
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    '&::before': {
      content: '""',
      position: 'absolute',
      zIndex: -1,
      inset: -60,
      backgroundImage: 'var(--bar-cover)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      filter: 'blur(48px)',
      opacity: 0.22,
    },
  },
  left: { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 },
  cover: {
    width: 56,
    height: 56,
    borderRadius: 6,
    objectFit: 'cover',
    flexShrink: 0,
  },
  text: { minWidth: 0 },
  line: {
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: 'inherit',
    textDecoration: 'none',
  },
  title: { fontSize: 14, fontWeight: 600 },
  artist: { fontSize: 12, color: theme.palette.text.secondary },
  where: { fontSize: 12, color: theme.palette.primary.main },
  centre: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    color: theme.palette.text.secondary,
  },
  tool: { padding: 7, color: 'inherit' },
  on: {
    color: theme.palette.text.primary,
    '&::after': {
      content: '""',
      position: 'absolute',
      bottom: 1,
      width: 4,
      height: 4,
      borderRadius: 2,
      background: 'currentColor',
    },
  },
  volume: {
    width: 92,
    marginRight: 8,
    color: theme.palette.text.primary,
    '&:hover $thumb': { opacity: 1 },
  },
  thumb: { opacity: 0, '&:focus-visible': { opacity: 1 } },
  rail: { height: 4, borderRadius: 2 },
  track: { height: 4, borderRadius: 2 },
}))

const Volume = ({ volume, onVolume, classes }) => {
  const translate = useTranslate()
  const [drag, setDrag] = useState(null)
  const [before, setBefore] = useState(1)
  const value = drag ?? volume
  return (
    <>
      <IconButton
        className={classes.tool}
        aria-label={translate('connect.mute')}
        onClick={() => {
          if (volume) setBefore(volume)
          onVolume(volume ? 0 : before)
        }}
      >
        {value ? (
          <VolumeIcon fontSize="small" />
        ) : (
          <MuteIcon fontSize="small" />
        )}
      </IconButton>
      <Slider
        className={classes.volume}
        classes={{
          thumb: classes.thumb,
          rail: classes.rail,
          track: classes.track,
        }}
        aria-label={translate('connect.volume')}
        max={1}
        step={0.01}
        value={value}
        onChange={(_, v) => setDrag(v)}
        onChangeCommitted={(_, v) => {
          onVolume(v)
          setDrag(null)
        }}
      />
    </>
  )
}

const Bar = ({
  cover,
  title,
  titleTo,
  artist,
  artistTo,
  where,
  heart,
  extra,
  position,
  duration,
  onSeek,
  disabled,
  volume,
  onVolume,
  noQueue,
  seekDisabled,
  ...transport
}) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const { side, fullscreen } = useSelector((s) => s.connect)
  const tool = (label, on, onClick, icon) => (
    <IconButton
      className={clsx(classes.tool, on && classes.on)}
      aria-label={translate(label)}
      aria-pressed={!!on}
      title={translate(label)}
      onClick={onClick}
    >
      {icon}
    </IconButton>
  )
  const panel = (name) =>
    dispatch(connectUi({ side: side === name ? null : name }))
  const text = (value, to, className) =>
    to ? (
      <Link to={to} className={clsx(classes.line, className)}>
        {value}
      </Link>
    ) : (
      <span className={clsx(classes.line, className)}>{value}</span>
    )

  return (
    <div
      className={classes.bar}
      data-testid="player-bar"
      style={cover ? { '--bar-cover': `url("${cover}")` } : undefined}
    >
      <div className={classes.left}>
        {cover && <img className={classes.cover} src={cover} alt="" />}
        <div className={classes.text}>
          {text(title, titleTo, classes.title)}
          {text(artist, artistTo, classes.artist)}
          {where && text(where, null, classes.where)}
        </div>
        {heart}
        {extra}
      </div>
      <div className={classes.centre}>
        <Transport {...transport} disabled={disabled} />
        <Progress
          position={position}
          duration={duration}
          onSeek={onSeek}
          disabled={disabled || seekDisabled}
        />
      </div>
      <div className={classes.right}>
        {tool(
          'connect.lyrics',
          side === 'lyrics',
          () => panel('lyrics'),
          <MicIcon fontSize="small" />,
        )}
        {!noQueue &&
          tool(
            'connect.queue',
            side === 'queue',
            () => panel('queue'),
            <QueueIcon fontSize="small" />,
          )}
        {tool(
          'connect.title',
          false,
          () => dispatch(connectUi({ panelOpen: true })),
          <DevicesIcon fontSize="small" />,
        )}
        {onVolume && (
          <Volume volume={volume} onVolume={onVolume} classes={classes} />
        )}
        {tool(
          'connect.fullscreen',
          fullscreen,
          () => dispatch(connectUi({ fullscreen: true })),
          <MaximizeIcon fontSize="small" />,
        )}
      </div>
    </div>
  )
}

export default Bar
