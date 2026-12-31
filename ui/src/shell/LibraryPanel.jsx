import React, { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  useDataProvider,
  useNotify,
  useQueryWithStore,
  useTranslate,
} from 'react-admin'
import { useDrop } from 'react-dnd'
import clsx from 'clsx'
import { makeStyles } from '@material-ui/core/styles'
import FavoriteIcon from '@material-ui/icons/Favorite'
import { canChangeTracks } from '../common'
import { Artwork } from '../common/Artwork'
import config from '../config'
import { DraggableTypes } from '../consts'
import { shellTokens } from '../themes/spotifyLayout'
import { LibraryIcon, PlusIcon } from './icons'
import { ellipsis } from './pageStyles'
import { useRecords } from './useRecords'

const useStyles = makeStyles((theme) => ({
  root: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: 10,
    backgroundColor: shellTokens.card,
    overflow: 'hidden',
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '8px 8px 4px 20px',
    fontSize: 14,
    fontWeight: 600,
    color: theme.palette.text.secondary,
    '& svg': { fontSize: 20 },
  },
  title: { flex: 1, margin: 0, fontSize: 'inherit', fontWeight: 'inherit' },
  add: {
    display: 'flex',
    padding: 10,
    borderRadius: '50%',
    color: 'inherit',
    '&:hover': { color: theme.palette.text.primary },
  },
  chips: { display: 'flex', gap: 6, padding: '4px 16px 10px' },
  chip: {
    height: 32,
    padding: '0 12px',
    border: 0,
    borderRadius: 16,
    font: 'inherit',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    color: theme.palette.text.primary,
    backgroundColor: shellTokens.raised,
    '&:hover': { backgroundColor: shellTokens.hover },
    '&[aria-pressed="true"]': {
      color: shellTokens.ink,
      backgroundColor: theme.palette.text.primary,
    },
  },
  list: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    padding: '0 8px 8px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    height: 56,
    padding: '0 8px',
    borderRadius: 8,
    color: theme.palette.text.primary,
    textDecoration: 'none',
    contentVisibility: 'auto',
    containIntrinsicSize: 'auto 56px',
    '&:hover': { backgroundColor: shellTokens.raised },
  },
  active: { backgroundColor: shellTokens.raised },
  dropping: { backgroundColor: shellTokens.hover },
  cover: {
    width: 44,
    height: 44,
    borderRadius: 4,
    flexShrink: 0,
    backgroundColor: shellTokens.raised,
  },
  round: { borderRadius: '50%' },
  liked: {
    display: 'grid',
    placeItems: 'center',
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
    '& svg': { fontSize: 20 },
  },
  text: { flex: 1, minWidth: 0 },
  name: { ...ellipsis, fontSize: 14, lineHeight: '20px', fontWeight: 600 },
  sub: {
    ...ellipsis,
    fontSize: 13,
    lineHeight: '18px',
    color: theme.palette.text.secondary,
  },
  all: {
    display: 'block',
    padding: '10px 8px',
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.secondary,
    textDecoration: 'none',
    '&:hover': { color: theme.palette.text.primary },
  },
}))

const Row = React.forwardRef(
  ({ to, record, round, cover, name, sub, dropping, onNavigate }, ref) => {
    const classes = useStyles()
    return (
      <div ref={ref}>
        <NavLink
          to={to}
          className={clsx(classes.row, dropping && classes.dropping)}
          activeClassName={classes.active}
          onClick={onNavigate}
          title={name}
        >
          {cover || (
            <Artwork
              record={record}
              square
              size={150}
              className={clsx(classes.cover, round && classes.round)}
            />
          )}
          <span className={classes.text}>
            <span className={classes.name}>{name}</span>
            <span className={classes.sub}>{sub}</span>
          </span>
        </NavLink>
      </div>
    )
  },
)
Row.displayName = 'Row'

// Songs and albums dropped on a playlist are added to it.
const PlaylistRow = ({ playlist, ...rest }) => {
  const dataProvider = useDataProvider()
  const notify = useNotify()
  const translate = useTranslate()
  const [{ isOver }, dropRef] = useDrop(() => ({
    accept: canChangeTracks(playlist) ? DraggableTypes.ALL : [],
    collect: (m) => ({ isOver: m.isOver() }),
    drop: (item) =>
      dataProvider
        .addToPlaylist(playlist.id, item)
        .then((res) =>
          notify('message.songsAddedToPlaylist', 'info', {
            smart_count: res.data?.added,
          }),
        )
        .catch(() => notify('ra.page.error', 'warning')),
  }))
  return (
    <Row
      ref={dropRef}
      to={`/playlist/${playlist.id}/show`}
      record={playlist}
      name={playlist.name}
      sub={`${translate('resources.playlist.name', { smart_count: 1 })} · ${translate('shell.songs', { smart_count: playlist.songCount })}`}
      dropping={isOver}
      {...rest}
    />
  )
}

const recentAlbums = {
  sort: { field: 'play_date', order: 'DESC' },
  filter: { recently_played: true },
  perPage: 20,
}
const topArtists = { sort: { field: 'play_count', order: 'DESC' }, perPage: 20 }
const MIXED = { album: 6, artist: 4 }

const LibraryPanel = ({ onNavigate }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const [only, setOnly] = useState(null)
  const { data, loaded } = useQueryWithStore({
    type: 'getList',
    resource: 'playlist',
    payload: {
      pagination: { page: 0, perPage: config.maxSidebarPlaylists },
      sort: { field: 'name' },
    },
  })
  const playlists = loaded && data ? Object.values(data) : []
  const albums = useRecords('album', recentAlbums).data || []
  const artists = (useRecords('artist', topArtists).data || []).filter(
    (a) => a.playCount > 0,
  )
  const kind = (key, n) =>
    translate(`resources.${key}.name`, { smart_count: n })
  const show = (key) => !only || only === key
  const some = (key, list) => (only ? list : list.slice(0, MIXED[key]))

  return (
    <section className={classes.root} aria-label={translate('shell.library')}>
      <div className={classes.head}>
        <LibraryIcon />
        <h2 className={classes.title}>{translate('shell.library')}</h2>
        <Link
          to="/playlist/create"
          className={classes.add}
          onClick={onNavigate}
          aria-label={translate('shell.createPlaylist')}
          title={translate('shell.createPlaylist')}
        >
          <PlusIcon />
        </Link>
      </div>
      <div className={classes.chips}>
        {['playlist', 'album', 'artist'].map((key) => (
          <button
            key={key}
            type="button"
            className={classes.chip}
            aria-pressed={only === key}
            onClick={() => setOnly(only === key ? null : key)}
          >
            {kind(key, 2)}
          </button>
        ))}
      </div>
      <div className={classes.list}>
        {config.enableFavourites && show('playlist') && (
          <Row
            to="/liked"
            name={translate('shell.liked')}
            sub={kind('playlist', 1)}
            onNavigate={onNavigate}
            cover={
              <span className={clsx(classes.cover, classes.liked)}>
                <FavoriteIcon />
              </span>
            }
          />
        )}
        {show('playlist') &&
          playlists.map((p) => (
            <PlaylistRow key={p.id} playlist={p} onNavigate={onNavigate} />
          ))}
        {show('album') &&
          some('album', albums).map((a) => (
            <Row
              key={a.id}
              to={`/album/${a.id}/show`}
              record={a}
              name={a.name}
              sub={`${kind('album', 1)} · ${a.albumArtist}`}
              onNavigate={onNavigate}
            />
          ))}
        {show('artist') &&
          some('artist', artists).map((a) => (
            <Row
              key={a.id}
              to={`/artist/${a.id}/show`}
              record={a}
              round
              name={a.name}
              sub={kind('artist', 1)}
              onNavigate={onNavigate}
            />
          ))}
        <Link
          to={`/${only || 'playlist'}`}
          className={classes.all}
          onClick={onNavigate}
        >
          {translate('shell.allOf', { name: kind(only || 'playlist', 2) })}
        </Link>
      </div>
    </section>
  )
}

export default LibraryPanel
