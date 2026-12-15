import React, { useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { Layout as RALayout, toggleSidebar } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { HotKeys } from 'react-hotkeys'
import Menu from './Menu'
import AppBar from './AppBar'
import Notification from './Notification'
import spotifyTheme from '../themes/spotifyLayout'
import spotifyStyles from './spotifyStyles'
import { getAccentColor } from './layoutPreference'
import { useSearchRefocus } from '../common'

const accent = getAccentColor()

const useStyles = makeStyles((theme) => ({
  ...spotifyStyles(accent),
  root: { paddingBottom: (props) => (props.addPadding ? '80px' : 0) },
  page: {
    flexGrow: 1,
    minWidth: 0,
    animation: '$rise 260ms cubic-bezier(.2,.7,.2,1)',
  },
  '@keyframes rise': {
    from: { opacity: 0, transform: 'translateY(10px)' },
    to: { opacity: 1, transform: 'none' },
  },
}))

const Page = ({ children }) => {
  const classes = useStyles({})
  const { pathname } = useLocation()
  // Re-keying on the route replays the entrance animation for each page.
  return (
    <div key={pathname} className={classes.page}>
      {children}
    </div>
  )
}

const SpotifyLayout = ({ children, ...props }) => {
  const theme = useMemo(() => spotifyTheme(accent), [])
  const queue = useSelector((state) => state.player?.queue)
  const classes = useStyles({ addPadding: queue.length > 0 })
  const dispatch = useDispatch()
  useSearchRefocus()

  const keyHandlers = {
    TOGGLE_MENU: useCallback(() => dispatch(toggleSidebar()), [dispatch]),
  }

  return (
    <HotKeys handlers={keyHandlers}>
      <RALayout
        {...props}
        className={classes.root}
        menu={Menu}
        appBar={AppBar}
        theme={theme}
        notification={Notification}
      >
        <Page>{children}</Page>
      </RALayout>
    </HotKeys>
  )
}

export default SpotifyLayout
