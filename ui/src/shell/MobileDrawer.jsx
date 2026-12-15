import React from 'react'
import { Drawer } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
  paper: {
    width: 288,
    maxWidth: '86vw',
    backgroundColor: theme.palette.background.paper,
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
