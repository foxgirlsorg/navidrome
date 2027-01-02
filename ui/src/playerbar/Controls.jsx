import React, { useState } from 'react'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { IconButton, Slider } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import PauseIcon from '@material-ui/icons/Pause'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
import SkipNextIcon from '@material-ui/icons/SkipNext'
import SkipPreviousIcon from '@material-ui/icons/SkipPrevious'
import {
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  SmartShuffleIcon,
} from '../shell/icons'
import { shellTokens } from '../themes/spotifyLayout'
import { clock } from './lines'

const useStyles = makeStyles((theme) => ({
  transport: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  button: { padding: 6, color: theme.palette.text.secondary },
  skip: { color: theme.palette.text.primary },
  on: {
    color: `var(--on-field, ${theme.palette.primary.main})`,
    '&::after': {
      content: '""',
      position: 'absolute',
      bottom: 0,
      width: 4,
      height: 4,
      borderRadius: 2,
      background: 'currentColor',
    },
  },
  play: {
    width: 38,
    height: 38,
    padding: 0,
    color: shellTokens.ink,
    background: theme.palette.text.primary,
    '&:hover': {
      background: theme.palette.text.primary,
      transform: 'scale(1.05)',
    },
  },
  large: {
    gap: 20,
    '& $button': { padding: 10 },
    '& $play': {
      width: 64,
      height: 64,
      padding: 0,
      color: shellTokens.ink,
    },
    '& $on': { color: 'var(--on-field)' },
    '& $play svg': { fontSize: 34 },
    '& $skip svg': { fontSize: 32 },
    [theme.breakpoints.down('sm')]: { gap: 0, justifyContent: 'space-between' },
  },
  progress: { display: 'flex', alignItems: 'center', gap: 10, width: '100%' },
  time: {
    fontSize: 11,
    width: 36,
    textAlign: 'center',
    color: theme.palette.text.secondary,
    fontVariantNumeric: 'tabular-nums',
  },
  stacked: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    rowGap: 0,
    '& $slider': { gridColumn: '1 / -1', order: -1 },
    '& $time:last-child': { justifySelf: 'end', textAlign: 'right' },
    '& $time': { textAlign: 'left', color: 'inherit', opacity: 0.8 },
  },
  slider: {
    flex: 1,
    padding: '8px 0 !important',
    color: theme.palette.text.primary,
    '&:hover': { color: `var(--on-field, ${theme.palette.primary.main})` },
    '&:hover $thumb': { opacity: 1 },
  },
  // Through `classes`: inside a nested theme the Mui class names get a suffix.
  thumb: { opacity: 0, '&:focus-visible': { opacity: 1 } },
  rail: {
    height: 4,
    borderRadius: 2,
    opacity: 1,
    background: `var(--field-rail, ${shellTokens.input})`,
  },
  track: { height: 4, borderRadius: 2 },
}))

export const Transport = ({
  playing,
  disabled,
  onToggle,
  onPrev,
  onNext,
  shuffle,
  smart,
  onShuffle,
  repeat,
  onRepeat,
  large,
}) => {
  const classes = useStyles()
  const translate = useTranslate()
  const active = !!repeat && repeat !== 'off'
  const button = (label, onClick, icon, className, pressed) => (
    <IconButton
      className={clsx(classes.button, className)}
      aria-label={translate(label)}
      aria-pressed={pressed}
      title={translate(label)}
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
    </IconButton>
  )
  return (
    <div className={clsx(classes.transport, large && classes.large)}>
      {onShuffle &&
        button(
          shuffle && smart ? 'connect.smartShuffle' : 'connect.shuffle',
          onShuffle,
          shuffle && smart ? (
            <SmartShuffleIcon fontSize="small" />
          ) : (
            <ShuffleIcon fontSize="small" />
          ),
          shuffle && classes.on,
          !!shuffle,
        )}
      {button(
        'player.previousTrackText',
        onPrev,
        <SkipPreviousIcon />,
        classes.skip,
      )}
      {button(
        playing ? 'player.clickToPauseText' : 'player.clickToPlayText',
        onToggle,
        playing ? <PauseIcon /> : <PlayArrowIcon />,
        classes.play,
      )}
      {button('player.nextTrackText', onNext, <SkipNextIcon />, classes.skip)}
      {onRepeat &&
        button(
          { one: 'connect.repeatOne', all: 'connect.repeatAll' }[repeat] ||
            'connect.repeat',
          onRepeat,
          repeat === 'one' ? (
            <RepeatOneIcon fontSize="small" />
          ) : (
            <RepeatIcon fontSize="small" />
          ),
          active && classes.on,
          active,
        )}
    </div>
  )
}

export const Progress = ({ position, duration, disabled, onSeek, stacked }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const [drag, setDrag] = useState(null)
  const value = drag ?? Math.min(position, duration || 0)
  return (
    <div className={clsx(classes.progress, stacked && classes.stacked)}>
      <span className={classes.time}>{clock(value)}</span>
      <Slider
        className={classes.slider}
        classes={{
          thumb: classes.thumb,
          rail: classes.rail,
          track: classes.track,
        }}
        aria-label={translate('connect.seek')}
        max={duration || 1}
        value={value}
        disabled={disabled}
        onChange={(_, v) => setDrag(v)}
        onChangeCommitted={(_, v) => {
          onSeek(v)
          setDrag(null)
        }}
      />
      <span className={classes.time}>{clock(duration)}</span>
    </div>
  )
}
