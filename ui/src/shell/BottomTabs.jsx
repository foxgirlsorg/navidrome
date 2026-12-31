import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { makeStyles } from '@material-ui/core/styles'
import { useTranslate } from 'react-admin'
import { TABS_HEIGHT } from '../playerbar/Bar'
import { shellTokens } from '../themes/spotifyLayout'
import { HomeIcon, LibraryIcon, SearchIcon } from './icons'
import { SEARCH_PATH } from './searchPath'

const useStyles = makeStyles((theme) => ({
  bar: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    height: TABS_HEIGHT,
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    backgroundColor: shellTokens.ground,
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
      label: translate('shell.homeTitle'),
    },
    { to: SEARCH_PATH, icon: SearchIcon, label: translate('shell.search') },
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
        className={`${classes.tab} ${/^\/(playlist|album|artist|song|liked|radio|share|stats)/.test(pathname) ? classes.active : ''}`}
        onClick={onLibrary}
      >
        <LibraryIcon />
        {translate('shell.library')}
      </button>
    </nav>
  )
}

export default BottomTabs
