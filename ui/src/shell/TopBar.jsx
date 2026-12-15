import React from 'react'
import { useHistory } from 'react-router-dom'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import MenuIcon from '@material-ui/icons/Menu'
import ChevronLeftIcon from '@material-ui/icons/ChevronLeft'
import ChevronRightIcon from '@material-ui/icons/ChevronRight'
import ActivityPanel from '../layout/ActivityPanel'
import NowPlayingPanel from '../layout/NowPlayingPanel'
import AccountMenu from './AccountMenu'

const useStyles = makeStyles((theme) => ({
  bar: {
    position: 'sticky',
    top: 0,
    zIndex: 800,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    height: 64,
    padding: '0 32px',
    backgroundColor: 'transparent',
    borderRadius: 0,
    transition: 'background-color 160ms',
    [theme.breakpoints.down('sm')]: {
      height: 56,
      padding: '0 8px 0 4px',
    },
  },
  nav: { display: 'flex', gap: 8 },
  navBtn: {
    width: 32,
    height: 32,
    padding: 0,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,.7)',
    '&:hover': { backgroundColor: 'rgba(0,0,0,.9)' },
  },
  title: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: '-0.01em',
    marginLeft: 8,
  },
  hiddenTitle: {
    position: 'absolute',
    width: 0,
    opacity: 0,
    pointerEvents: 'none',
  },
  scrolled: { backgroundColor: '#121212' },
  tools: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    color: '#b3b3b3',
  },
}))

const TopBar = ({ mobile, onMenu }) => {
  const classes = useStyles()
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const history = useHistory()
  return (
    <header className={`${classes.bar} ${scrolled ? classes.scrolled : ''}`}>
      {mobile ? (
        <IconButton aria-label="Menu" onClick={onMenu} color="inherit">
          <MenuIcon />
        </IconButton>
      ) : (
        <div className={classes.nav}>
          <IconButton
            className={classes.navBtn}
            aria-label="Back"
            onClick={() => history.goBack()}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            className={classes.navBtn}
            aria-label="Forward"
            onClick={() => history.goForward()}
          >
            <ChevronRightIcon />
          </IconButton>
        </div>
      )}
      <span
        id="react-admin-title"
        className={mobile ? classes.title : classes.hiddenTitle}
      />
      <div className={classes.tools}>
        <NowPlayingPanel />
        <ActivityPanel />
        <AccountMenu />
      </div>
    </header>
  )
}

export default TopBar
