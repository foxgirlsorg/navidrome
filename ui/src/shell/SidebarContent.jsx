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
import HomeOutlinedIcon from '@material-ui/icons/HomeOutlined'
import AlbumOutlinedIcon from '@material-ui/icons/AlbumOutlined'
import MicNoneIcon from '@material-ui/icons/MicNone'
import MusicNoteIcon from '@material-ui/icons/MusicNote'
import FavoriteIcon from '@material-ui/icons/Favorite'
import AddIcon from '@material-ui/icons/Add'
import SettingsIcon from '@material-ui/icons/Settings'
import config from '../config'
import { canChangeTracks } from '../common'
import { DraggableTypes } from '../consts'
import AdminNav from './AdminNav'

const MUTED = '#b3b3b3'
const DIVIDER = '#282828'

const useStyles = makeStyles((theme) => ({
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
    padding: 24,
    color: theme.palette.text.primary,
    textDecoration: 'none',
    fontWeight: 700,
    fontSize: 22,
    letterSpacing: '-0.02em',
    minWidth: 0,
  },
  logo: {
    height: 28,
    width: 28,
    borderRadius: 6,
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
    overflowY: 'auto',
    padding: '0 16px 16px',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    height: 40,
    color: MUTED,
    textDecoration: 'none',
    fontSize: 14,
    fontWeight: 700,
    minWidth: 0,
    transition: 'color 120ms',
    '& svg': { fontSize: 24, flexShrink: 0 },
    '&:hover': { color: '#fff' },
  },
  itemText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  active: { color: '#fff' },
  sectionLabel: {
    marginTop: 24,
    color: MUTED,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  tile: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderRadius: 2,
    flexShrink: 0,
    transition: 'filter 120ms',
  },
  createTile: {
    backgroundColor: MUTED,
    color: '#000',
    '& svg': { fontSize: 18 },
  },
  likedTile: {
    backgroundColor: '#5038a0',
    color: '#fff',
    '& svg': { fontSize: 12 },
  },
  special: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    height: 40,
    color: MUTED,
    textDecoration: 'none',
    fontSize: 14,
    fontWeight: 400,
    minWidth: 0,
    transition: 'color 120ms',
    '&:hover': { color: '#fff' },
    '&:hover $tile': { filter: 'brightness(1.25)' },
  },
  secondaryGroup: { marginTop: 16 },
  divider: {
    height: 1,
    margin: '16px 0 8px',
    backgroundColor: DIVIDER,
  },
  playlist: {
    display: 'block',
    height: 32,
    lineHeight: '32px',
    color: MUTED,
    textDecoration: 'none',
    fontSize: 14,
    fontWeight: 400,
    minWidth: 0,
    transition: 'color 120ms',
    '&:hover': { color: '#fff' },
  },
  dropping: { backgroundColor: 'rgba(255,255,255,.1)' },
  secondary: {
    display: 'block',
    height: 32,
    lineHeight: '32px',
    color: MUTED,
    textDecoration: 'none',
    fontSize: 12,
    fontWeight: 400,
    transition: 'color 120ms',
    '&:hover': { color: '#fff' },
  },
  bottom: { padding: '0 16px 16px' },
}))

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
        className={`${classes.playlist} ${isOver ? classes.dropping : ''}`}
        activeClassName={classes.active}
        onClick={onNavigate}
        title={pls.name}
      >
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
        className={classes.playlist}
        activeClassName={classes.active}
        onClick={onNavigate}
      >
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
        <Item to="/" exact icon={<HomeOutlinedIcon />} onNavigate={onNavigate}>
          {translate('shell.home', { _: 'Home' })}
        </Item>
        <Item to="/album" icon={<AlbumOutlinedIcon />} onNavigate={onNavigate}>
          {name('album', 'Albums')}
        </Item>
        <Item to="/artist" icon={<MicNoneIcon />} onNavigate={onNavigate}>
          {name('artist', 'Artists')}
        </Item>
        <Item to="/song" icon={<MusicNoteIcon />} onNavigate={onNavigate}>
          {name('song', 'Songs')}
        </Item>

        <div className={classes.sectionLabel}>
          {translate('menu.playlists', { _: 'Playlists' })}
        </div>
        <NavLink
          to="/playlist/create"
          className={classes.special}
          onClick={onNavigate}
        >
          <span className={`${classes.tile} ${classes.createTile}`}>
            <AddIcon />
          </span>
          <span className={classes.itemText}>
            {translate('shell.createPlaylist', { _: 'Create Playlist' })}
          </span>
        </NavLink>
        {config.enableFavourites && (
          <NavLink
            to="/album/starred"
            className={classes.special}
            activeClassName={classes.active}
            onClick={onNavigate}
          >
            <span className={`${classes.tile} ${classes.likedTile}`}>
              <FavoriteIcon />
            </span>
            <span className={classes.itemText}>
              {translate('shell.likedSongs', { _: 'Liked Songs' })}
            </span>
          </NavLink>
        )}
        <div className={classes.divider} />
        <Playlists onNavigate={onNavigate} />

        <div className={classes.secondaryGroup}>
          <NavLink
            to="/radio"
            className={classes.secondary}
            activeClassName={classes.active}
            onClick={onNavigate}
          >
            {name('radio', 'Radios')}
          </NavLink>
          {config.enableSharing && (
            <NavLink
              to="/share"
              className={classes.secondary}
              activeClassName={classes.active}
              onClick={onNavigate}
            >
              {name('share', 'Shares')}
            </NavLink>
          )}
        </div>
      </div>
      {permissions === 'admin' && (
        <div className={classes.bottom}>
          <Item to="/admin" icon={<SettingsIcon />} onNavigate={onNavigate}>
            {translate('shell.admin', { _: 'Admin' })}
          </Item>
        </div>
      )}
    </div>
  )
}

export default SidebarContent
