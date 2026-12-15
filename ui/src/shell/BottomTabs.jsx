import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { makeStyles } from '@material-ui/core/styles'
import HomeIcon from '@material-ui/icons/Home'
import AlbumIcon from '@material-ui/icons/Album'
import MicIcon from '@material-ui/icons/Mic'
import MusicNoteIcon from '@material-ui/icons/MusicNote'
import LibraryMusicIcon from '@material-ui/icons/LibraryMusic'
import { useTranslate } from 'react-admin'

const useStyles = makeStyles((theme) => ({
  '@global': {
    // The player's full-screen mobile view takes over the bottom of the screen.
    'body:has(.react-jinke-music-player-mobile) nav[aria-label="Main"]': {
      display: 'none',
    },
  },
  bar: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    height: 56,
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    backgroundColor: theme.palette.background.default,
    zIndex: 900,
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  tab: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    color: theme.palette.text.secondary,
    textDecoration: 'none',
    background: 'none',
    border: 0,
    font: 'inherit',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'color 140ms',
    '& svg': {
      fontSize: 24,
      transition: 'transform 160ms cubic-bezier(.2,.7,.2,1)',
    },
    '&:active svg': { transform: 'scale(0.9)' },
  },
  active: { color: theme.palette.text.primary },
}))

const BottomTabs = ({ onLibrary }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const { pathname } = useLocation()
  const tabs = [
    {
      to: '/',
      exact: true,
      icon: HomeIcon,
      label: translate('shell.home', { _: 'Home' }),
    },
    {
      to: '/album',
      icon: AlbumIcon,
      label: translate('resources.album.name', { smart_count: 2, _: 'Albums' }),
    },
    {
      to: '/artist',
      icon: MicIcon,
      label: translate('resources.artist.name', {
        smart_count: 2,
        _: 'Artists',
      }),
    },
    {
      to: '/song',
      icon: MusicNoteIcon,
      label: translate('resources.song.name', { smart_count: 2, _: 'Songs' }),
    },
  ]
  return (
    <nav className={classes.bar} aria-label="Main">
      {tabs.map(({ to, exact, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          exact={exact}
          className={classes.tab}
          activeClassName={classes.active}
        >
          <Icon />
          {label}
        </NavLink>
      ))}
      <button
        type="button"
        className={`${classes.tab} ${/^\/(playlist|radio|share)/.test(pathname) ? classes.active : ''}`}
        onClick={onLibrary}
      >
        <LibraryMusicIcon />
        {translate('shell.library', { _: 'Library' })}
      </button>
    </nav>
  )
}

export default BottomTabs
