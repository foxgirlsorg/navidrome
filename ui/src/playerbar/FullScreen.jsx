import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslate } from 'react-admin'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { connectUi } from '../connect/reducer'
import { css, deepen, useCoverColor } from '../shell/coverColor'
import {
  ChevronDownIcon,
  DevicesIcon,
  MicIcon,
  QueueIcon,
} from '../shell/icons'
import { shellTokens } from '../themes/spotifyLayout'
import { Progress, Transport } from './Controls'
import { useNarrow } from './usePlayerBar'

const useStyles = makeStyles((theme) => ({
  root: {
    position: 'fixed',
    inset: 0,
    zIndex: 1300,
    display: 'flex',
    flexDirection: 'column',
    padding: '24px 48px 24px',
    boxSizing: 'border-box',
    overflow: 'hidden',
    color: '#fff',
    fontFamily: theme.typography.fontFamily,
    transition: 'background-color 300ms',
    // The accent and the grey of the ground both need lifting on a coloured field.
    '--on-field': `color-mix(in srgb, ${theme.palette.primary.main} 72%, white)`,
    '--field-rail': 'rgba(255,255,255,0.24)',
    '& button': { color: 'inherit' },
    [theme.breakpoints.down('sm')]: {
      padding:
        'calc(8px + env(safe-area-inset-top)) 24px calc(16px + env(safe-area-inset-bottom))',
    },
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    fontSize: 14,
    [theme.breakpoints.down('sm')]: { margin: '0 -12px' },
  },
  from: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: 'inherit',
    textDecoration: 'none',
    '& b': { fontWeight: 600 },
    [theme.breakpoints.down('sm')]: {
      textAlign: 'center',
      paddingRight: 48,
      order: 1,
    },
  },
  stage: {
    flex: 1,
    minHeight: 0,
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 6fr)',
    gap: 64,
    alignItems: 'center',
    padding: '16px 48px',
    // Without lyrics the cover takes the middle.
    [theme.breakpoints.up('md')]: {
      '&:has([data-no-lyrics])': { gridTemplateColumns: 'minmax(0, 1fr)' },
      '&:has([data-no-lyrics]) > $lyrics': { display: 'none' },
    },
    [theme.breakpoints.down('sm')]: {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 16,
      padding: '8px 0 16px',
    },
  },
  sleeve: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    minWidth: 0,
    width: 'min(100%, calc(100vh - 380px))',
    justifySelf: 'center',
    [theme.breakpoints.down('sm')]: { width: 'min(100%, calc(100vh - 400px))' },
  },
  cover: {
    width: '100%',
    aspectRatio: '1',
    borderRadius: 8,
    objectFit: 'cover',
  },
  name: { display: 'flex', alignItems: 'center', gap: 12, width: '100%' },
  text: { flex: 1, minWidth: 0 },
  line: {
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: 'inherit',
  },
  title: { fontSize: 28, lineHeight: '36px', fontWeight: 700 },
  artist: { fontSize: 16, lineHeight: '24px', opacity: 0.8 },
  lyrics: {
    height: '100%',
    minHeight: 0,
    width: '100%',
    [theme.breakpoints.down('sm')]: { flex: 1 },
  },
  foot: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
    alignItems: 'center',
    gap: '8px 24px',
    '& > :first-child': { gridColumn: '1 / -1' },
    [theme.breakpoints.down('sm')]: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'stretch',
      gap: 12,
    },
  },
  next: {
    fontSize: 14,
    opacity: 0.8,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  tools: {
    display: 'flex',
    justifyContent: 'flex-end',
    [theme.breakpoints.down('sm')]: {
      justifyContent: 'space-between',
      margin: '0 -12px',
    },
  },
  on: { color: 'var(--on-field) !important' },
}))

const FullScreen = ({
  cover,
  title,
  artist,
  album,
  albumTo,
  next,
  heart,
  timer,
  noQueue,
  lyrics,
  progress,
  transport,
}) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const narrow = useNarrow()
  const [reading, setReading] = useState(false)
  const side = useSelector((s) => s.connect.side)
  const { color } = useCoverColor(cover)
  const close = () => dispatch(connectUi({ fullscreen: false }))
  useEffect(() => {
    const onKey = (e) =>
      e.key === 'Escape' && dispatch(connectUi({ fullscreen: false }))
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch])

  const tool = (label, onClick, icon, on) => (
    <IconButton
      className={clsx(on && classes.on)}
      aria-label={translate(label)}
      aria-pressed={on}
      title={translate(label)}
      onClick={onClick}
    >
      {icon}
    </IconButton>
  )
  const name = (
    <div className={classes.name}>
      <div className={classes.text}>
        <span className={clsx(classes.line, classes.title)}>{title}</span>
        <span className={clsx(classes.line, classes.artist)}>{artist}</span>
      </div>
      {heart}
    </div>
  )
  const showLyrics = !narrow || reading

  return (
    <div
      className={classes.root}
      role="dialog"
      aria-label={title}
      style={{
        backgroundColor: color ? css(deepen(color)) : shellTokens.raised,
      }}
    >
      <div className={classes.head}>
        {album ? (
          <Link className={classes.from} to={albumTo || '/'} onClick={close}>
            {!narrow && `${translate('connect.playingFrom')} `}
            <b>{album}</b>
          </Link>
        ) : (
          <span className={classes.from} />
        )}
        <IconButton
          aria-label={translate('connect.exitFullscreen')}
          title={translate('connect.exitFullscreen')}
          onClick={close}
        >
          <ChevronDownIcon />
        </IconButton>
      </div>
      <div className={classes.stage}>
        {!(narrow && reading) && (
          <div className={classes.sleeve}>
            {cover && <img className={classes.cover} src={cover} alt="" />}
            {!narrow && name}
          </div>
        )}
        {showLyrics && <div className={classes.lyrics}>{lyrics}</div>}
        {narrow && name}
      </div>
      <div className={classes.foot}>
        <Progress {...progress} stacked />
        {!narrow && (
          <div className={classes.next}>
            {next && translate('connect.next', { title: next })}
          </div>
        )}
        <Transport {...transport} large />
        <div className={classes.tools}>
          {tool(
            'connect.title',
            () => dispatch(connectUi({ panelOpen: true })),
            <DevicesIcon fontSize="small" />,
          )}
          {narrow &&
            tool(
              'connect.lyrics',
              () => setReading(!reading),
              <MicIcon fontSize="small" />,
              reading,
            )}
          {timer}
          {!noQueue &&
            tool(
              'connect.queue',
              () =>
                dispatch(
                  connectUi({
                    side: 'queue',
                    ...(!narrow && { fullscreen: false }),
                  }),
                ),
              <QueueIcon fontSize="small" />,
              side === 'queue',
            )}
        </div>
      </div>
    </div>
  )
}

export default FullScreen
