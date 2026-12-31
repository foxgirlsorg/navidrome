import React from 'react'
import { useHistory } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import MenuIcon from '@material-ui/icons/Menu'
import ChevronLeftIcon from '@material-ui/icons/ChevronLeft'
import ChevronRightIcon from '@material-ui/icons/ChevronRight'
import ActivityPanel from '../layout/ActivityPanel'
import NowPlayingPanel from '../layout/NowPlayingPanel'
import AccountMenu from './AccountMenu'
import ConnectButton from '../connect/ConnectButton'
import { shellTokens } from '../themes/spotifyLayout'
import SearchField from './SearchField'

const useStyles = makeStyles((theme) => ({
  bar: {
    position: 'sticky',
    top: 8,
    zIndex: 800,
    display: 'grid',
    gridTemplateColumns:
      'minmax(210px, 1fr) minmax(120px, 440px) minmax(max-content, 1fr)',
    alignItems: 'center',
    gap: 16,
    height: 64,
    padding: '0 20px',
    transition: 'background-color 160ms',
    [theme.breakpoints.down('sm')]: {
      top: 0,
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      gap: 8,
      height: 56,
      padding: '0 8px 0 16px',
    },
  },
  scrolled: {
    backgroundColor: theme.palette.background.default,
    [theme.breakpoints.down('sm')]: { backgroundColor: shellTokens.ground },
  },
  detail: { color: 'var(--page-ink)' },
  detailScrolled: { backgroundColor: 'var(--page) !important' },
  left: { display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 },
  search: { minWidth: 0 },
  navBtn: { width: 36, height: 36, padding: 0, color: 'inherit' },
  title: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: 20,
    lineHeight: '28px',
    fontWeight: 700,
    letterSpacing: '-0.015em',
    marginLeft: 4,
    [theme.breakpoints.down('sm')]: { marginLeft: 0 },
  },
  hiddenTitle: {
    position: 'absolute',
    width: 0,
    overflow: 'hidden',
    opacity: 0,
    pointerEvents: 'none',
  },
  tools: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
}))

const TopBar = ({ mobile, admin, detail, heading, onMenu }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const [scrollY, setScrollY] = React.useState(0)
  React.useEffect(() => {
    // Only the two points where the bar changes matter.
    const onScroll = () =>
      setScrollY(window.scrollY > 260 ? 2 : window.scrollY > 8 ? 1 : 0)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const history = useHistory()
  const showTitle = heading || (detail && scrollY > 1)
  return (
    <header
      className={clsx(
        classes.bar,
        scrollY > 0 && classes.scrolled,
        detail && classes.detail,
        detail && scrollY > 0 && classes.detailScrolled,
      )}
    >
      <div className={classes.left}>
        {mobile && admin && (
          <IconButton
            aria-label={translate('ra.action.open_menu')}
            onClick={onMenu}
            color="inherit"
          >
            <MenuIcon />
          </IconButton>
        )}
        {(!mobile || detail) && (
          <IconButton
            className={classes.navBtn}
            aria-label={translate('ra.action.back')}
            onClick={() => history.goBack()}
          >
            <ChevronLeftIcon />
          </IconButton>
        )}
        {!mobile && (
          <IconButton
            className={classes.navBtn}
            aria-label={translate('shell.forward')}
            onClick={() => history.goForward()}
          >
            <ChevronRightIcon />
          </IconButton>
        )}
        <span
          id="react-admin-title"
          className={showTitle ? classes.title : classes.hiddenTitle}
        />
      </div>
      {!mobile && (
        <div className={classes.search}>
          <SearchField hotkey />
        </div>
      )}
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
