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
import HomeIcon from '@material-ui/icons/Home'
import HomeOutlinedIcon from '@material-ui/icons/HomeOutlined'
import AlbumIcon from '@material-ui/icons/Album'
import AlbumOutlinedIcon from '@material-ui/icons/AlbumOutlined'
import MicIcon from '@material-ui/icons/Mic'
import MicNoneIcon from '@material-ui/icons/MicNone'
import MusicNoteIcon from '@material-ui/icons/MusicNote'
import FavoriteIcon from '@material-ui/icons/FavoriteBorder'
import RadioIcon from '@material-ui/icons/Radio'
import ShareIcon from '@material-ui/icons/Share'
import QueueMusicIcon from '@material-ui/icons/QueueMusic'
import AddIcon from '@material-ui/icons/Add'
import SettingsIcon from '@material-ui/icons/Settings'
import config from '../config'
import { canChangeTracks } from '../common'
import { DraggableTypes } from '../consts'
import AdminNav from './AdminNav'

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
    padding: '20px 20px 12px',
    color: theme.palette.text.primary,
    textDecoration: 'none',
    fontWeight: 800,
    fontSize: 20,
    letterSpacing: '-0.02em',
    minWidth: 0,
  },
  logo: {
    height: 32,
    width: 32,
    borderRadius: 8,
    objectFit: 'cover',
    flexShrink: 0,
  },
  brandName: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  scroll: { flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 8px 12px' },
  group: { marginTop: 12 },
  groupHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px 4px',
    color: theme.palette.text.secondary,
    fontSize: 13,
    fontWeight: 700,
  },
  groupAction: {
    display: 'flex',
    color: 'inherit',
    borderRadius: 999,
    padding: 4,
    transition: 'color 140ms, background-color 140ms',
    '&:hover': {
      color: theme.palette.text.primary,
      backgroundColor: theme.palette.action.selected,
    },
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    height: 42,
    padding: '0 12px',
    borderRadius: 8,
    color: theme.palette.text.secondary,
    textDecoration: 'none',
    fontSize: 15,
    fontWeight: 600,
    minWidth: 0,
    transition: 'color 140ms, background-color 140ms',
    '& svg': { fontSize: 24, flexShrink: 0 },
    '&:hover': { color: theme.palette.text.primary },
  },
  itemText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  active: {
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.action.selected,
  },
  playlist: { height: 36, fontWeight: 500, fontSize: 14, paddingLeft: 12 },
  dropping: { backgroundColor: theme.palette.action.hover },
  foot: { padding: 8 },
}))

const Item = ({
  to,
  exact,
  icon,
  activeIcon,
  children,
  className,
  onNavigate,
  ...rest
}) => {
  const classes = useStyles()
  const [hit, setHit] = React.useState(false)
  return (
    <NavLink
      to={to}
      exact={exact}
      className={`${classes.item} ${className || ''}`}
      activeClassName={classes.active}
      onClick={onNavigate}
      isActive={(m) => {
        setHit(!!m)
        return !!m
      }}
      {...rest}
    >
      {hit && activeIcon ? activeIcon : icon}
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
        className={`${classes.item} ${classes.playlist} ${isOver ? classes.dropping : ''}`}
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
    <div className={classes.group}>
      <div className={classes.groupHead}>
        <span>{translate('menu.playlists', { _: 'Playlists' })}</span>
        <Link
          to="/playlist/create"
          className={classes.groupAction}
          aria-label={translate('ra.action.create', { _: 'Create' })}
          onClick={onNavigate}
        >
          <AddIcon fontSize="small" />
        </Link>
      </div>
      {list.map((pls) => (
        <PlaylistItem key={pls.id} pls={pls} onNavigate={onNavigate} />
      ))}
      <Item
        to="/playlist"
        exact
        icon={<QueueMusicIcon />}
        className={classes.playlist}
        onNavigate={onNavigate}
      >
        {translate('shell.allPlaylists', { _: 'All playlists' })}
      </Item>
    </div>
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
        <Item
          to="/"
          exact
          icon={<HomeOutlinedIcon />}
          activeIcon={<HomeIcon />}
          onNavigate={onNavigate}
        >
          {translate('shell.home', { _: 'Home' })}
        </Item>
        <Item
          to="/album"
          icon={<AlbumOutlinedIcon />}
          activeIcon={<AlbumIcon />}
          onNavigate={onNavigate}
        >
          {name('album', 'Albums')}
        </Item>
        <Item
          to="/artist"
          icon={<MicNoneIcon />}
          activeIcon={<MicIcon />}
          onNavigate={onNavigate}
        >
          {name('artist', 'Artists')}
        </Item>
        <Item to="/song" icon={<MusicNoteIcon />} onNavigate={onNavigate}>
          {name('song', 'Songs')}
        </Item>
        <div className={classes.group}>
          {config.enableFavourites && (
            <Item
              to="/album/starred"
              icon={<FavoriteIcon />}
              onNavigate={onNavigate}
            >
              {translate('menu.albumList.starred', { _: 'Favourites' })}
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
        </div>
        <Playlists onNavigate={onNavigate} />
      </div>
      {permissions === 'admin' && (
        <div className={classes.foot}>
          <Item to="/admin" icon={<SettingsIcon />} onNavigate={onNavigate}>
            {translate('shell.admin', { _: 'Admin' })}
          </Item>
        </div>
      )}
    </div>
  )
}

export default SidebarContent
