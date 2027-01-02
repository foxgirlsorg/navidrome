import React, { useCallback, useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { Notification } from 'react-admin'
import { HotKeys } from 'react-hotkeys'
import { toggleSidebar } from 'react-admin'
import { ThemeProvider, createMuiTheme } from '@material-ui/core/styles'
import { makeStyles } from '@material-ui/core/styles'
import { useMediaQuery } from '@material-ui/core'
import spotifyTheme, { accentInk, shellTokens } from '../themes/spotifyLayout'
import spotifyStyles from '../layout/spotifyStyles'
import { getAccentColor } from '../layout/layoutPreference'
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
import { useCoverField } from './useCoverTint'
import { useActionTitles } from './useActionTitles'
import { BAR_HEIGHT, PHONE_BAR_HEIGHT, TABS_HEIGHT } from '../playerbar/Bar'
import { SIDE_WIDTH } from '../playerbar/SidePanel'
import { usePlayerBar } from '../playerbar/usePlayerBar'

const accent = getAccentColor()
const GAP = 8

const useStyles = makeStyles((theme) => ({
  ...spotifyStyles(accent),
  frame: {
    minHeight: '100vh',
    backgroundColor: shellTokens.ground,
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    display: 'grid',
    gridTemplateColumns: '280px minmax(0, 1fr)',
    gap: GAP,
    padding: GAP,
    paddingBottom: (p) => (p.queue ? BAR_HEIGHT : GAP),
    paddingRight: (p) => GAP + (p.side ? SIDE_WIDTH : 0),
    boxSizing: 'border-box',
    [theme.breakpoints.down('sm')]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gap: 0,
      padding: 0,
      paddingBottom: (p) =>
        `calc(${TABS_HEIGHT + (p.queue ? PHONE_BAR_HEIGHT + 12 : 0)}px + env(safe-area-inset-bottom))`,
    },
  },
  side: {
    position: 'sticky',
    top: GAP,
    alignSelf: 'start',
    height: (p) => `calc(100vh - ${GAP + (p.queue ? BAR_HEIGHT : GAP)}px)`,
    minHeight: 0,
  },
  main: {
    minWidth: 0,
    minHeight: (p) => `calc(100vh - ${GAP + (p.queue ? BAR_HEIGHT : GAP)}px)`,
    backgroundColor: theme.palette.background.default,
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    // Until the cover's colour is known.
    '--page': shellTokens.raised,
    '--page-ink': shellTokens.text,
    [theme.breakpoints.down('sm')]: {
      minHeight: '100vh',
      backgroundColor: shellTokens.ground,
    },
  },
  liked: { '--page': accent, '--page-ink': accentInk(accent) },
  // The window scrolls, not the panel, so this fixed mask gives the panel its round corners.
  corners: {
    position: 'fixed',
    zIndex: 850,
    top: GAP,
    left: 280 + 2 * GAP,
    right: (p) => GAP + (p.side ? SIDE_WIDTH : 0),
    bottom: (p) => (p.queue ? BAR_HEIGHT : GAP),
    borderRadius: 10,
    boxShadow: `0 0 0 ${GAP}px ${shellTokens.ground}`,
    pointerEvents: 'none',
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
  const liked = pathname === '/liked'
  useCoverField(mainRef, pathname, detail)
  return (
    <div className={classes.frame}>
      {!mobile && (
        <aside className={classes.side}>
          <SidebarContent admin={admin} />
        </aside>
      )}
      <div className={clsx(classes.main, liked && classes.liked)} ref={mainRef}>
        <TopBar
          mobile={mobile}
          admin={admin}
          detail={detail || liked}
          heading={!detail && !/^\/($|search|liked)/.test(pathname)}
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
      {!mobile && <div className={classes.corners} />}
      {mobile && (
        <>
          <MobileDrawer open={drawer} onClose={closeDrawer}>
            <SidebarContent admin={admin} onNavigate={closeDrawer} />
          </MobileDrawer>
          <BottomTabs onLibrary={() => setDrawer(true)} />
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
