import React from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslate, usePermissions } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import {
  AlbumIcon,
  ArtistIcon,
  HomeIcon,
  RadioIcon,
  SettingsIcon,
  ShareIcon,
  SongIcon,
  StatsIcon,
} from './icons'
import config from '../config'
import { shellTokens } from '../themes/spotifyLayout'
import AdminNav from './AdminNav'
import LibraryPanel from './LibraryPanel'

const useStyles = makeStyles((theme) => {
  const muted = theme.palette.text.secondary
  const text = theme.palette.text.primary
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
      gap: 8,
      [theme.breakpoints.down('sm')]: { gap: 0 },
    },
    panel: {
      flexShrink: 0,
      borderRadius: 10,
      backgroundColor: shellTokens.card,
      padding: '4px 4px 8px',
    },
    adminPanel: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
    },
    // Two by two, so the library below keeps its room.
    nav: { display: 'grid', gridTemplateColumns: '1fr 1fr' },
    brand: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '10px 16px 8px',
      color: text,
      textDecoration: 'none',
      fontWeight: 700,
      fontSize: 15,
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
    item: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      height: 36,
      margin: '0 4px',
      padding: '0 10px',
      borderRadius: 8,
      color: muted,
      textDecoration: 'none',
      fontSize: 14,
      fontWeight: 500,
      minWidth: 0,
      transition: 'color 120ms, background-color 120ms',
      '& svg': { fontSize: 18, flexShrink: 0 },
      '&:hover': { color: text, backgroundColor: theme.palette.action.hover },
    },
    itemText: {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    active: { color: text, fontWeight: 600 },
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
        <div className={`${classes.panel} ${classes.adminPanel}`}>
          {brand}
          <AdminNav onNavigate={onNavigate} />
        </div>
      </div>
    )
  }

  const name = (key) => translate(`resources.${key}.name`, { smart_count: 2 })
  const nav = [
    ['/', <HomeIcon key="i" />, translate('shell.homeTitle'), true],
    ['/album', <AlbumIcon key="i" />, name('album')],
    ['/artist', <ArtistIcon key="i" />, name('artist')],
    ['/song', <SongIcon key="i" />, name('song')],
    ['/radio', <RadioIcon key="i" />, name('radio')],
    config.enableSharing && ['/share', <ShareIcon key="i" />, name('share')],
    ['/stats', <StatsIcon key="i" />, translate('stats.name')],
    permissions === 'admin' && [
      '/admin',
      <SettingsIcon key="i" />,
      translate('shell.admin'),
    ],
  ].filter(Boolean)
  return (
    <div className={classes.root}>
      <nav className={classes.panel} aria-label={config.siteName}>
        {brand}
        <div className={classes.nav}>
          {nav.map(([to, icon, label, exact]) => (
            <Item
              key={to}
              to={to}
              exact={exact}
              icon={icon}
              onNavigate={onNavigate}
            >
              {label}
            </Item>
          ))}
        </div>
      </nav>
      <LibraryPanel onNavigate={onNavigate} />
    </div>
  )
}

export default SidebarContent
