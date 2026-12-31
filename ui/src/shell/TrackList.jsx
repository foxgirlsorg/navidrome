import React from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { useMediaQuery } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import EqualizerIcon from '@material-ui/icons/Equalizer'
import { useIsBlocked } from '../blocked/useBlocked'
import { SongContextMenu } from '../common'
import { Artwork } from '../common/Artwork'
import { clock } from '../playerbar/lines'
import { ellipsis } from './pageStyles'
import { usePlay } from './usePlay'

const useStyles = makeStyles((theme) => ({
  list: { listStyle: 'none', margin: 0, padding: 0 },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    height: 56,
    margin: '0 -8px',
    padding: '0 8px',
    borderRadius: 8,
    cursor: 'pointer',
    contentVisibility: 'auto',
    containIntrinsicSize: 'auto 56px',
    '&:hover': { backgroundColor: theme.palette.background.paper },
    '@media (hover: hover)': {
      '& $menu': { visibility: 'hidden' },
      '&:hover $menu, &:focus-within $menu': { visibility: 'visible' },
    },
  },
  missing: { opacity: 0.4, cursor: 'default' },
  number: {
    width: 20,
    flexShrink: 0,
    textAlign: 'center',
    fontSize: 14,
    color: theme.palette.text.secondary,
    '& svg': {
      display: 'block',
      margin: 'auto',
      fontSize: 18,
      color: theme.palette.primary.main,
    },
  },
  cover: { width: 40, height: 40, borderRadius: 4, flexShrink: 0 },
  text: { flex: '2 1 0', minWidth: 0 },
  title: {
    ...ellipsis,
    maxWidth: '100%',
    padding: 0,
    border: 0,
    background: 'none',
    font: 'inherit',
    fontSize: 14,
    lineHeight: '20px',
    fontWeight: 600,
    textAlign: 'left',
    color: theme.palette.text.primary,
    cursor: 'inherit',
  },
  current: { color: theme.palette.primary.main },
  sub: {
    ...ellipsis,
    fontSize: 13,
    lineHeight: '18px',
    color: theme.palette.text.secondary,
    '& a': {
      color: 'inherit',
      textDecoration: 'none',
      '&:hover': { textDecoration: 'underline' },
    },
  },
  album: { flex: '1 1 0' },
  end: {
    flexShrink: 0,
    minWidth: 44,
    textAlign: 'right',
    fontSize: 13,
    color: theme.palette.text.secondary,
    fontVariantNumeric: 'tabular-nums',
  },
  menu: { flexShrink: 0 },
}))

const Row = ({ song: listed, index, sub, album, end, onPlay }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const isBlocked = useIsBlocked()
  // The stored copy knows about hearts given since the list was loaded.
  const stored = useSelector((s) => s.admin?.resources?.song?.data?.[listed.id])
  const song = stored || listed
  const current = useSelector((s) => s.player?.current?.trackId === song.id)
  const link = (to, name) =>
    to ? (
      <Link to={to} onClick={(e) => e.stopPropagation()}>
        {name}
      </Link>
    ) : (
      name
    )
  const albumLink = link(
    song.albumId && `/album/${song.albumId}/show`,
    song.album,
  )
  const play = song.missing ? undefined : () => onPlay(song.id)
  return (
    <li
      className={clsx(classes.row, song.missing && classes.missing)}
      style={isBlocked(song) ? { opacity: 0.4 } : undefined}
      onClick={play}
    >
      {index !== undefined && (
        <span className={classes.number}>
          {current ? (
            <EqualizerIcon titleAccess={translate('shell.playing')} />
          ) : (
            index + 1
          )}
        </span>
      )}
      <Artwork record={song} size={120} square className={classes.cover} />
      <div className={classes.text}>
        <button
          type="button"
          className={clsx(classes.title, current && classes.current)}
          disabled={song.missing}
          onClick={(e) => {
            e.stopPropagation()
            play()
          }}
        >
          {song.title}
        </button>
        <span className={classes.sub}>
          {sub === 'album'
            ? albumLink
            : link(
                song.artistId && `/artist/${song.artistId}/show`,
                song.artist,
              )}
        </span>
      </div>
      {album && (
        <span className={clsx(classes.sub, classes.album)}>{albumLink}</span>
      )}
      <SongContextMenu record={song} resource="song" className={classes.menu} />
      <span className={classes.end}>
        {end ? end(song) : clock(song.duration)}
      </span>
    </li>
  )
}

// Songs with their covers. Pressing one plays the list from there.
const TrackList = ({ songs, shown, numbered, sub, album, end }) => {
  const classes = useStyles()
  const wide = useMediaQuery('(min-width:1100px)')
  const play = usePlay()
  return (
    <ol className={classes.list}>
      {(shown ? songs.slice(0, shown) : songs).map((song, i) => (
        <Row
          key={song.id}
          song={song}
          index={numbered ? i : undefined}
          sub={sub}
          album={album && wide}
          end={end}
          onPlay={(id) => play.songs(songs, id)}
        />
      ))}
    </ol>
  )
}

export default TrackList
