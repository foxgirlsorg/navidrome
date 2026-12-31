import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
import { formatDuration2 } from '../utils'
import subsonic from '../subsonic'
import { css, inkOn, useCoverColor } from './coverColor'
import { ShuffleIcon } from './icons'
import { ellipsis, pageStyles } from './pageStyles'
import { usePlay } from './usePlay'

const HEIGHT = 272
const PHONE_HEIGHT = 200
const BAND = 44

const useStyles = makeStyles((theme) => ({
  ...pageStyles(theme),
  shelf: {
    display: 'flex',
    gap: 4,
    height: HEIGHT,
    overflowX: 'auto',
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': { display: 'none' },
    [theme.breakpoints.down('sm')]: {
      height: PHONE_HEIGHT,
      margin: '0 -16px',
      padding: '0 16px',
    },
  },
  record: {
    display: 'flex',
    flex: `1 0 ${BAND}px`,
    maxWidth: 72,
    height: '100%',
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: theme.palette.background.paper,
    transition: 'flex-basis 260ms cubic-bezier(.2,.7,.2,1)',
  },
  open: {
    flex: `0 0 ${HEIGHT + BAND}px`,
    maxWidth: 'none',
    [theme.breakpoints.down('sm')]: {
      flexBasis: PHONE_HEIGHT + BAND,
    },
  },
  spine: {
    flex: '1 0 auto',
    minWidth: BAND,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
    padding: '12px 0',
    boxSizing: 'border-box',
    border: 0,
    font: 'inherit',
    fontSize: 13,
    fontWeight: 600,
    color: 'inherit',
    background: 'none',
    cursor: 'pointer',
    '&:focus-visible': { outlineOffset: -4, outlineColor: 'currentColor' },
    '@media (hover: hover)': { '&:hover $spineName': { opacity: 0.75 } },
  },
  spineName: {
    ...ellipsis,
    flex: 1,
    minHeight: 0,
    writingMode: 'vertical-rl',
    textAlign: 'left',
    fontSize: 14,
    lineHeight: '20px',
  },
  openSpine: { flex: `0 0 ${BAND}px`, cursor: 'default' },
  cover: {
    display: 'block',
    height: '100%',
    aspectRatio: '1',
    '& img': {
      display: 'block',
      width: '100%',
      height: '100%',
      objectFit: 'cover',
    },
  },
  about: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    minHeight: 48,
  },
  text: { flex: 1, minWidth: 0 },
  name: {
    ...ellipsis,
    fontSize: 20,
    lineHeight: '26px',
    fontWeight: 700,
    letterSpacing: '-0.015em',
    color: 'inherit',
    textDecoration: 'none',
  },
  meta: {
    ...ellipsis,
    fontSize: 14,
    lineHeight: '20px',
    color: theme.palette.text.secondary,
    '& a': { color: 'inherit', textDecoration: 'none' },
    '& a:hover': { textDecoration: 'underline' },
  },
}))

const Record = ({ album, open, onPick }) => {
  const classes = useStyles()
  const { color, imgUrl } = useCoverColor(
    subsonic.getCoverArtUrl(album, 600, true),
  )
  const colours = color && { backgroundColor: css(color), color: inkOn(color) }
  return (
    <div
      className={clsx(classes.record, open && classes.open)}
      style={colours || undefined}
    >
      <button
        type="button"
        className={clsx(classes.spine, open && classes.openSpine)}
        aria-pressed={open}
        aria-label={`${album.name}, ${album.albumArtist}`}
        title={open ? undefined : `${album.name}, ${album.albumArtist}`}
        onClick={onPick}
      >
        <span>{album.maxYear || ''}</span>
        <span className={classes.spineName}>{album.name}</span>
      </button>
      {open && (
        <Link
          to={`/album/${album.id}/show`}
          className={classes.cover}
          tabIndex={-1}
          aria-hidden="true"
        >
          {imgUrl && <img src={imgUrl} alt="" />}
        </Link>
      )}
    </div>
  )
}

// Albums as records on a shelf: the one picked slides out to show its cover.
const SpineShelf = ({ albums }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const play = usePlay()
  const [picked, setPicked] = useState(null)
  if (!albums) return <div className={classes.shelf} aria-hidden="true" />
  const album = albums.find((a) => a.id === picked) || albums[0]
  const facts = [
    album.maxYear || null,
    translate('shell.songs', { smart_count: album.songCount }),
    formatDuration2(album.duration),
  ].filter(Boolean)
  return (
    <>
      <div className={classes.shelf}>
        {albums.map((a) => (
          <Record
            key={a.id}
            album={a}
            open={a.id === album.id}
            onPick={(e) => {
              setPicked(a.id)
              const el = e.currentTarget.parentElement
              setTimeout(
                () =>
                  el.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' }),
                280,
              )
            }}
          />
        ))}
      </div>
      <div className={classes.about}>
        <div className={classes.text}>
          <Link to={`/album/${album.id}/show`} className={classes.name}>
            {album.name}
          </Link>
          <span className={classes.meta}>
            <Link to={`/artist/${album.albumArtistId}/show`}>
              {album.albumArtist}
            </Link>
            {` · ${facts.join(' · ')}`}
          </span>
        </div>
        <IconButton
          className={classes.round}
          aria-label={translate('shell.shuffleNamed', { name: album.name })}
          title={translate('connect.shuffle')}
          onClick={() => play.all('album', album.id, true)}
        >
          <ShuffleIcon fontSize="small" />
        </IconButton>
        <IconButton
          className={classes.play}
          aria-label={translate('shell.playNamed', { name: album.name })}
          onClick={() => play.all('album', album.id)}
        >
          <PlayArrowIcon />
        </IconButton>
      </div>
    </>
  )
}

export default SpineShelf
