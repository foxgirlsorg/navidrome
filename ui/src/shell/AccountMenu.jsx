import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useLogout, usePermissions, useTranslate } from 'react-admin'
import {
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import ArrowDropDownIcon from '@material-ui/icons/ArrowDropDown'
import UserAvatar from '../common/UserAvatar'
import { AboutDialog } from '../dialogs/AboutDialog'
import { clearQueue } from '../actions'
import config from '../config'

const useStyles = makeStyles((theme) => ({
  pill: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    height: 32,
    padding: '2px 8px 2px 2px',
    border: 'none',
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,.7)',
    color: '#fff',
    cursor: 'pointer',
    minWidth: 0,
    transition: 'background-color 120ms',
    '&:hover': { backgroundColor: '#282828' },
  },
  pillName: {
    maxWidth: 140,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: 14,
    fontWeight: 700,
    [theme.breakpoints.down('xs')]: {
      display: 'none',
    },
  },
  pillCaret: {
    color: '#fff',
    fontSize: 24,
    flexShrink: 0,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    padding: theme.spacing(1.5, 2),
    minWidth: 220,
  },
  identity: {
    minWidth: 0,
  },
  name: {
    fontWeight: 600,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  username: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
}))

const AccountMenu = () => {
  const translate = useTranslate()
  const classes = useStyles()
  const dispatch = useDispatch()
  const logout = useLogout()
  const { permissions } = usePermissions()
  const [anchorEl, setAnchorEl] = useState(null)
  const [aboutOpen, setAboutOpen] = useState(false)

  const name = localStorage.getItem('name') || ''
  const username = localStorage.getItem('username') || ''
  const isAdmin = permissions === 'admin'
  const canLogout = !config.auth || !!config.extAuthLogoutURL

  const close = () => setAnchorEl(null)

  const openAbout = () => {
    close()
    setAboutOpen(true)
  }

  const handleLogout = () => {
    close()
    dispatch(clearQueue())
    logout()
  }

  return (
    <>
      <Tooltip title={translate('menu.account', { _: 'Account' })}>
        <button
          type="button"
          className={classes.pill}
          aria-label={translate('menu.account', { _: 'Account' })}
          aria-haspopup="true"
          aria-controls={anchorEl ? 'account-menu' : undefined}
          onClick={(event) => setAnchorEl(event.currentTarget)}
        >
          <UserAvatar size={28} />
          <span className={classes.pillName}>{name}</span>
          <ArrowDropDownIcon className={classes.pillCaret} />
        </button>
      </Tooltip>
      <Menu
        id="account-menu"
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={close}
        getContentAnchorEl={null}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ style: { borderRadius: 12 } }}
      >
        <div className={classes.header}>
          <UserAvatar size={40} />
          <div className={classes.identity}>
            <Typography className={classes.name} variant="body1">
              {name}
            </Typography>
            <Typography
              className={classes.username}
              variant="caption"
              color="textSecondary"
              component="div"
            >
              {username}
            </Typography>
          </div>
        </div>
        <Divider />
        <MenuItem component={Link} to="/personal" onClick={close}>
          {translate('menu.account_menu.profile', {
            _: 'Profile & settings',
          })}
        </MenuItem>
        <MenuItem onClick={openAbout}>
          {translate('menu.about', { _: 'About' })}
        </MenuItem>
        {isAdmin && (
          <MenuItem component={Link} to="/admin" onClick={close}>
            {translate('menu.account_menu.admin', {
              _: 'Admin panel',
            })}
          </MenuItem>
        )}
        {canLogout && <Divider />}
        {canLogout && (
          <MenuItem onClick={handleLogout}>
            {translate('ra.auth.logout', { _: 'Log out' })}
          </MenuItem>
        )}
      </Menu>
      {aboutOpen && <AboutDialog open onClose={() => setAboutOpen(false)} />}
    </>
  )
}

export default AccountMenu
