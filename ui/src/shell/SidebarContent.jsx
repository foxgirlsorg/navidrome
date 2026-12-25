import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  useQueryWithStore,
  useTranslate,
  useDataProvider,
  useNotify,
  usePermissions,
} from 'react-admin'
import { useDrop } from 'react-dnd'
import { makeStyles } from '@material-ui/core/styles'
import {
  AlbumIcon,
  ArtistIcon,
  HeartIcon,
  HomeIcon,
  PlaylistIcon,
  PlusIcon,
  RadioIcon,
  SettingsIcon,
  ShareIcon,
  SongIcon,
} from './icons'
import config from '../config'
import { canChangeTracks } from '../common'
import { DraggableTypes } from '../consts'
import AdminNav from './AdminNav'

const useStyles = makeStyles((theme) => {
  const muted = theme.palette.text.secondary
  const text = theme.palette.text.primary
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
    },
    brand: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '18px 20px 10px',
      color: text,
      textDecoration: 'none',
      fontWeight: 500,
      fontSize: 14,
      minWidth: 0,
    },
    logo: {
      height: 20,
      width: 20,
      borderRadius: 4,
      objectFit: 'cover',
      flexShrink: 0,
    },
    brandName: {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    scroll: {
      flex: 1,
      minHeight: 0,
      overflowX: 'hidden',
      overflowY: 'auto',
      padding: '0 4px 16px',
    },
    item: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      height: 32,
      margin: '1px 4px',
      padding: '0 12px',
      borderRadius: 8,
      color: muted,
      textDecoration: 'none',
      fontSize: 14,
      fontWeight: 500,
      minWidth: 0,
      transition: 'color 120ms, background-color 120ms',
      '& svg': { fontSize: 16, flexShrink: 0 },
      '&:hover': { color: text, backgroundColor: theme.palette.action.hover },
    },
    itemText: {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    active: { color: text, fontWeight: 600 },
    section: {
      display: 'flex',
      alignItems: 'center',
      height: 34,
      margin: '14px 4px 0',
      padding: '0 4px 0 12px',
      color: muted,
      fontSize: 13,
      '& span': { flex: 1 },
      '& a': {
        display: 'flex',
        padding: 8,
        color: muted,
        '&:hover': { color: text },
      },
      '& svg': { fontSize: 16 },
    },
    dropping: { backgroundColor: theme.palette.action.selected },
    bottom: { padding: '0 4px 8px' },
  }
})

const Item = ({ to, exact, icon, children, className, onNavigate }) => {
  const classes = useStyles()
  return (
    <NavLink
      to={to}
      exact={exact}
      className={`${classes.item} ${className || ''}`}
      activeClassName={classes.active}
      onClick={onNavigate}
    >
      {icon}
      <span className={classes.itemText}>{children}</span>
    </NavLink>
  )
}

const PlaylistItem = ({ pls, onNavigate }) => {
  const classes = useStyles()
  const dataProvider = useDataProvider()
  const notify = useNotify()
  const [{ isOver }, dropRef] = useDrop(() => ({
    accept: canChangeTracks(pls) ? DraggableTypes.ALL : [],
    collect: (m) => ({ isOver: m.isOver() }),
    drop: (item) =>
      dataProvider
        .addToPlaylist(pls.id, item)
        .then((res) =>
          notify('message.songsAddedToPlaylist', 'info', {
            smart_count: res.data?.added,
          }),
        )
        .catch(() => notify('ra.page.error', 'warning')),
  }))
  return (
    <div ref={dropRef}>
      <NavLink
        to={`/playlist/${pls.id}/show`}
        className={`${classes.item} ${isOver ? classes.dropping : ''}`}
        activeClassName={classes.active}
        onClick={onNavigate}
        title={pls.name}
      >
        <PlaylistIcon />
        <span className={classes.itemText}>{pls.name}</span>
      </NavLink>
    </div>
  )
}

const Playlists = ({ onNavigate }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const { data, loaded } = useQueryWithStore({
    type: 'getList',
    resource: 'playlist',
    payload: {
      pagination: { page: 0, perPage: config.maxSidebarPlaylists },
      sort: { field: 'name' },
    },
  })
  const list = loaded && data ? Object.keys(data).map((id) => data[id]) : []
  return (
    <>
      {list.map((pls) => (
        <PlaylistItem key={pls.id} pls={pls} onNavigate={onNavigate} />
      ))}
      <NavLink
        to="/playlist"
        exact
        className={classes.item}
        activeClassName={classes.active}
        onClick={onNavigate}
      >
        <PlaylistIcon />
        {translate('shell.allPlaylists', { _: 'All playlists' })}
      </NavLink>
    </>
  )
}

const SidebarContent = ({ admin, onNavigate }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const { permissions } = usePermissions()
  const logo = config.brandingAssets?.logo
  const brand = (
    <Link to="/" className={classes.brand} onClick={onNavigate}>
      {logo && <img src={logo} alt="" className={classes.logo} />}
      <span className={classes.brandName}>{config.siteName}</span>
    </Link>
  )

  if (admin) {
    return (
      <div className={classes.root}>
        {brand}
        <div className={classes.scroll}>
          <AdminNav onNavigate={onNavigate} />
        </div>
      </div>
    )
  }

  const name = (key, fallback) =>
    translate(`resources.${key}.name`, { smart_count: 2, _: fallback })
  return (
    <div className={classes.root}>
      {brand}
      <div className={classes.scroll}>
        <Item exact to="/" icon={<HomeIcon />} onNavigate={onNavigate}>
          {translate('shell.home', { _: 'Home' })}
        </Item>

        <div className={classes.section}>
          <span>{translate('menu.library', { _: 'Library' })}</span>
        </div>
        <Item to="/album" icon={<AlbumIcon />} onNavigate={onNavigate}>
          {name('album', 'Albums')}
        </Item>
        <Item to="/artist" icon={<ArtistIcon />} onNavigate={onNavigate}>
          {name('artist', 'Artists')}
        </Item>
        <Item to="/song" icon={<SongIcon />} onNavigate={onNavigate}>
          {name('song', 'Songs')}
        </Item>
        {config.enableFavourites && (
          <Item
            to="/album/starred"
            icon={<HeartIcon />}
            onNavigate={onNavigate}
          >
            {translate('shell.likedSongs', { _: 'Favourites' })}
          </Item>
        )}
        <Item to="/radio" icon={<RadioIcon />} onNavigate={onNavigate}>
          {name('radio', 'Radios')}
        </Item>
        {config.enableSharing && (
          <Item to="/share" icon={<ShareIcon />} onNavigate={onNavigate}>
            {name('share', 'Shares')}
          </Item>
        )}

        <div className={classes.section}>
          <span>{translate('menu.playlists', { _: 'Playlists' })}</span>
          <Link
            to="/playlist/create"
            onClick={onNavigate}
            aria-label={translate('shell.createPlaylist', {
              _: 'Create Playlist',
            })}
          >
            <PlusIcon />
          </Link>
        </div>
        <Playlists onNavigate={onNavigate} />
      </div>
      <div className={classes.bottom}>
        {permissions === 'admin' && (
          <Item to="/admin" icon={<SettingsIcon />} onNavigate={onNavigate}>
            {translate('shell.admin', { _: 'Admin' })}
          </Item>
        )}
      </div>
    </div>
  )
}

export default SidebarContent
