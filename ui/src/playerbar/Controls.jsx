import React, { useState } from 'react'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { IconButton, Slider } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import PauseIcon from '@material-ui/icons/Pause'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
import SkipNextIcon from '@material-ui/icons/SkipNext'
import SkipPreviousIcon from '@material-ui/icons/SkipPrevious'
import { RepeatIcon, RepeatOneIcon, ShuffleIcon } from '../shell/icons'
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
    color: theme.palette.text.primary,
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
    color: theme.palette.background.default,
    background: theme.palette.text.primary,
    '&:hover': {
      background: theme.palette.text.primary,
      transform: 'scale(1.05)',
    },
  },
  large: {
    width: 64,
    height: 64,
    background: `var(--full-accent, ${theme.palette.primary.main})`,
    '&:hover': {
      background: `var(--full-accent, ${theme.palette.primary.main})`,
    },
    '& svg': { fontSize: 32 },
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
    '& $time': { textAlign: 'left' },
  },
  slider: {
    flex: 1,
    padding: '8px 0 !important',
    color: `var(--full-accent, ${theme.palette.primary.main})`,
    '&:hover $thumb': { opacity: 1 },
  },
  // Through `classes`: inside a nested theme the Mui class names get a suffix.
  thumb: { opacity: 0, '&:focus-visible': { opacity: 1 } },
  rail: { height: 4, borderRadius: 2 },
  track: { height: 4, borderRadius: 2 },
}))

export const Transport = ({
  playing,
  disabled,
  onToggle,
  onPrev,
  onNext,
  shuffle,
  onShuffle,
  repeat,
  onRepeat,
  large,
}) => {
  const classes = useStyles()
  const translate = useTranslate()
  const button = (label, onClick, icon, className) => (
    <IconButton
      className={clsx(classes.button, className)}
      aria-label={translate(label)}
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
    </IconButton>
  )
  return (
    <div className={classes.transport}>
      {onShuffle &&
        button(
          'connect.shuffle',
          onShuffle,
          <ShuffleIcon fontSize="small" />,
          shuffle && classes.on,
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
        clsx(classes.play, large && classes.large),
      )}
      {button('player.nextTrackText', onNext, <SkipNextIcon />, classes.skip)}
      {onRepeat &&
        button(
          'connect.repeat',
          onRepeat,
          repeat === 'one' ? (
            <RepeatOneIcon fontSize="small" />
          ) : (
            <RepeatIcon fontSize="small" />
          ),
          repeat && classes.on,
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
