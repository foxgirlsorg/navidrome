import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslate } from 'react-admin'
import { Badge, IconButton } from '@material-ui/core'
import DevicesIcon from '@material-ui/icons/Devices'
import { connectUi } from './reducer'

const ConnectButton = ({ iconClass, ...props }) => {
  const dispatch = useDispatch()
  const translate = useTranslate()
  const invites = useSelector((s) => s.connect.invites.length)
  return (
    <IconButton
      color="inherit"
      aria-label={translate('connect.title')}
      title={translate('connect.title')}
      data-testid="connect-button"
      {...props}
      onClick={(e) => {
        e.stopPropagation()
        dispatch(connectUi({ panelOpen: true }))
      }}
    >
      <Badge badgeContent={invites} color="primary">
        <DevicesIcon className={iconClass} />
      </Badge>
    </IconButton>
  )
}

const ConnectWhenAvailable = (props) =>
  useSelector((s) => !!s.connect) ? <ConnectButton {...props} /> : null

export default ConnectWhenAvailable
