import React, { useCallback, useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { Notification } from 'react-admin'
import { HotKeys } from 'react-hotkeys'
import { toggleSidebar } from 'react-admin'
import { ThemeProvider, createMuiTheme } from '@material-ui/core/styles'
import { makeStyles } from '@material-ui/core/styles'
import { useMediaQuery } from '@material-ui/core'
import spotifyTheme from '../themes/spotifyLayout'
import spotifyStyles from '../layout/spotifyStyles'
import { getShellAccent } from '../layout/layoutPreference'
import { useSearchRefocus } from '../common'
import config from '../config'
import authProvider from '../authProvider'
import { startEventStream } from '../eventStream'
import { Dialogs } from '../dialogs/Dialogs'
import { isAdminPath } from './adminItems'
import SidebarContent from './SidebarContent'
import TopBar from './TopBar'
import BottomTabs from './BottomTabs'
import MobileDrawer from './MobileDrawer'
import ErrorBoundary from './ErrorBoundary'
import { useCoverGlow } from './useCoverTint'
import { useActionTitles } from './useActionTitles'
import { SIDE_WIDTH } from '../playerbar/SidePanel'
import { usePlayerBar } from '../playerbar/usePlayerBar'

const accent = getShellAccent()
const PLAYER_HEIGHT = 84
const TABS_HEIGHT = 56

const useStyles = makeStyles((theme) => ({
  ...spotifyStyles(accent),
  frame: {
    minHeight: '100vh',
    backgroundColor: theme.palette.background.default,
    color: theme.palette.text.primary,
    display: 'grid',
    gridTemplateColumns: '232px minmax(0, 1fr)',
    paddingBottom: (p) => (p.queue ? PLAYER_HEIGHT : 0),
    paddingRight: (p) => (p.side ? SIDE_WIDTH : 0),
    [theme.breakpoints.down('sm')]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
      padding: 0,
      paddingBottom: (p) => TABS_HEIGHT + (p.queue ? 8 : 0),
    },
  },
  side: {
    position: 'sticky',
    top: 0,
    alignSelf: 'start',
    height: (p) => `calc(100vh - ${p.queue ? PLAYER_HEIGHT : 0}px)`,
    backgroundColor: theme.palette.background.default,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  main: {
    minWidth: 0,
    minHeight: (p) => `calc(100vh - ${p.queue ? PLAYER_HEIGHT : 0}px)`,
    backgroundColor: theme.palette.background.default,
    position: 'relative',
    isolation: 'isolate',
    overflow: 'clip',
    // The cover, blurred, glows behind the page head.
    '&::before': {
      content: '""',
      position: 'absolute',
      zIndex: -1,
      top: -60,
      left: -60,
      right: -60,
      height: 420,
      backgroundImage: 'var(--cover)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      filter: 'blur(48px)',
      opacity: 0.5,
      maskImage: 'linear-gradient(#000, rgba(0,0,0,.85) 30%, transparent 92%)',
      pointerEvents: 'none',
    },
    display: 'flex',
    flexDirection: 'column',
    [theme.breakpoints.down('sm')]: {
      minHeight: '100vh',
    },
  },
  page: {
    flexGrow: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    animation: '$rise 240ms cubic-bezier(.2,.7,.2,1)',
  },
  '@keyframes rise': {
    from: { opacity: 0, transform: 'translateY(8px)' },
    to: { opacity: 1, transform: 'none' },
  },
}))

const Frame = ({ children }) => {
  const queue = useSelector(
    (s) => (s.player?.queue || []).length > 0 || !!s.connect?.barVisible,
  )
  const playerBar = usePlayerBar()
  const side = useSelector((s) => !!s.connect?.side) && playerBar && queue
  const classes = useStyles({ queue, side })
  const { pathname } = useLocation()
  const mobile = useMediaQuery((t) => t.breakpoints.down('sm'))
  const admin = isAdminPath(pathname)
  const [drawer, setDrawer] = React.useState(false)
  const closeDrawer = useCallback(() => setDrawer(false), [])
  const mainRef = React.useRef(null)
  useActionTitles(mainRef)
  const detail = /\/(album|playlist|artist)\/[^/]+\/show/.test(pathname)
  useCoverGlow(mainRef, pathname, detail)
  const nowCover = useSelector((s) => s.player?.current?.cover)
  useEffect(() => {
    const root = document.documentElement
    if (nowCover) root.style.setProperty('--now-cover', `url("${nowCover}")`)
    return () => root.style.removeProperty('--now-cover')
  }, [nowCover])

  return (
    <div className={classes.frame}>
      {!mobile && (
        <aside className={classes.side}>
          <SidebarContent admin={admin} />
        </aside>
      )}
      <div className={classes.main} ref={mainRef}>
        <TopBar
          mobile={mobile}
          admin={admin}
          heading={!detail && pathname !== '/'}
          onMenu={() => setDrawer(true)}
        />
        <main
          key={pathname}
          className={classes.page}
          data-detail={detail || undefined}
        >
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
      {mobile && (
        <>
          <MobileDrawer open={drawer} onClose={closeDrawer}>
            <SidebarContent admin={admin} onNavigate={closeDrawer} />
          </MobileDrawer>
          {!admin && <BottomTabs onLibrary={() => setDrawer(true)} />}
        </>
      )}
    </div>
  )
}

const ShellLayout = ({ children }) => {
  const theme = useMemo(() => createMuiTheme(spotifyTheme(accent)), [])
  const dispatch = useDispatch()
  useSearchRefocus()
  // Live scan status and activity events (the classic menu starts this too).
  useEffect(() => {
    if (config.devActivityPanel) {
      authProvider
        .checkAuth()
        .then(() => startEventStream(dispatch))
        .catch(() => {})
    }
  }, [dispatch])
  const keyHandlers = {
    TOGGLE_MENU: useCallback(() => dispatch(toggleSidebar()), [dispatch]),
  }

  return (
    <ThemeProvider theme={theme}>
      <HotKeys handlers={keyHandlers}>
        <Frame>{children}</Frame>
        <Notification />
        <Dialogs />
      </HotKeys>
    </ThemeProvider>
  )
}

export default ShellLayout
