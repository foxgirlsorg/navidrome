import React from 'react'
import { Drawer } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { shellTokens } from '../themes/spotifyLayout'

const useStyles = makeStyles((theme) => ({
  paper: {
    width: 340,
    maxWidth: '88vw',
    boxSizing: 'border-box',
    paddingBottom: 'env(safe-area-inset-bottom)',
    fontFamily: theme.typography.fontFamily,
    backgroundColor: shellTokens.card,
    backgroundImage: 'none',
  },
}))

const MobileDrawer = ({ open, onClose, children }) => {
  const classes = useStyles()
  return (
    <Drawer
      open={open}
      onClose={onClose}
      classes={{ paper: classes.paper }}
      ModalProps={{ keepMounted: false }}
    >
      {children}
    </Drawer>
  )
}

export default MobileDrawer
