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
import ConnectButton from '../connect/ConnectButton'

const useStyles = makeStyles((theme) => ({
  bar: {
    position: 'sticky',
    top: 0,
    zIndex: 800,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    height: 64,
    padding: '0 16px 0 12px',
    backgroundColor: 'transparent',
    borderRadius: 0,
    transition: 'background-color 160ms',
    [theme.breakpoints.down('sm')]: {
      height: 56,
      padding: '0 8px 0 4px',
    },
  },
  nav: { display: 'flex' },
  navBtn: {
    width: 32,
    height: 32,
    padding: 0,
    color: theme.palette.text.secondary,
  },
  title: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: 22,
    lineHeight: '28px',
    fontWeight: 600,
    letterSpacing: '-0.015em',
    marginLeft: 4,
  },
  hiddenTitle: {
    position: 'absolute',
    width: 0,
    opacity: 0,
    pointerEvents: 'none',
  },
  scrolled: {
    backgroundColor: 'rgba(14,13,12,0.7)',
    backdropFilter: 'blur(22px)',
  },
  tools: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    color: theme.palette.text.secondary,
  },
}))

const TopBar = ({ mobile, heading, onMenu }) => {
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
        className={mobile || heading ? classes.title : classes.hiddenTitle}
      />
      <div className={classes.tools}>
        <NowPlayingPanel />
        <ActivityPanel />
        <ConnectButton />
        <AccountMenu />
      </div>
    </header>
  )
}

export default TopBar
