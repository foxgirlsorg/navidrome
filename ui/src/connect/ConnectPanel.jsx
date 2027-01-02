import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNotify, useTranslate } from 'react-admin'
import {
  Button,
  Drawer,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Switch,
  TextField,
  Typography,
} from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import CloseIcon from '@material-ui/icons/Close'
import ComputerIcon from '@material-ui/icons/Computer'
import SmartphoneIcon from '@material-ui/icons/Smartphone'
import { deviceId, sessionAction } from './client'
import { connectUi } from './reducer'

const useStyles = makeStyles((theme) => ({
  paper: {
    width: 340,
    maxWidth: '100vw',
    padding: theme.spacing(2),
    boxSizing: 'border-box',
    gap: theme.spacing(2),
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 12,
    padding: theme.spacing(2),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
  },
  device: { borderRadius: 8 },
  active: { color: theme.palette.primary.main },
  row: { display: 'flex', gap: theme.spacing(1), alignItems: 'center' },
  code: { fontSize: 24, letterSpacing: '0.2em', fontWeight: 700 },
}))

const Sessions = ({ classes }) => {
  const translate = useTranslate()
  const notify = useNotify()
  const connect = useSelector((s) => s.connect)
  const { accountSession, devices, invites } = connect
  const session = connect.session || accountSession
  const elsewhere =
    !connect.session &&
    accountSession &&
    devices.find((d) => d.id === accountSession.deviceId)
  const [code, setCode] = useState('')
  const [user, setUser] = useState('')
  const act = (action, params) =>
    sessionAction(action, params).catch(() =>
      notify('connect.sessionFailed', 'warning'),
    )

  return (
    <div className={classes.card}>
      <Typography variant="subtitle1">
        {translate('connect.together')}
      </Typography>
      {invites.map((i) => (
        <div className={classes.row} key={i.code}>
          <Typography variant="body2" style={{ flex: 1 }}>
            {translate('connect.invitedBy', { user: i.host })}
          </Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={() => act('join', { code: i.code })}
          >
            {translate('connect.join')}
          </Button>
        </div>
      ))}
      {!session && (
        <>
          <Button
            variant="contained"
            color="primary"
            onClick={() => act('create')}
          >
            {translate('connect.startSession')}
          </Button>
          <form
            className={classes.row}
            onSubmit={(e) => {
              e.preventDefault()
              code && act('join', { code })
            }}
          >
            <TextField
              label={translate('connect.code')}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              fullWidth
            />
            <Button type="submit">{translate('connect.join')}</Button>
          </form>
        </>
      )}
      {session && (
        <>
          <Typography variant="body2" color="textSecondary">
            {translate('connect.listening', {
              users: session.members.join(', '),
            })}
          </Typography>
          {elsewhere && (
            <Typography variant="body2" color="textSecondary">
              {translate('connect.sessionOn', { device: elsewhere.name })}
            </Typography>
          )}
          {elsewhere && !session.isHost && (
            <Button
              variant="contained"
              color="primary"
              onClick={() => act('join', { code: session.code, move: true })}
            >
              {translate('connect.listenHere')}
            </Button>
          )}
          {session.isHost && (
            <>
              <div className={classes.row}>
                <span className={classes.code}>{session.code}</span>
                <Button
                  onClick={() => navigator.clipboard?.writeText(session.code)}
                >
                  {translate('connect.copy')}
                </Button>
              </div>
              <form
                className={classes.row}
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!user) return
                  act('invite', { username: user }).then(() => {
                    notify('connect.invited')
                    setUser('')
                  })
                }}
              >
                <TextField
                  label={translate('connect.username')}
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  fullWidth
                />
                <Button type="submit">{translate('connect.invite')}</Button>
              </form>
              <FormControlLabel
                control={
                  <Switch
                    color="primary"
                    checked={session.guestControl}
                    onChange={(e) =>
                      act('guestControl', { enabled: e.target.checked })
                    }
                  />
                }
                label={translate('connect.guestControl')}
              />
              <FormControlLabel
                control={
                  <Switch
                    color="primary"
                    checked={session.guestQueue}
                    onChange={(e) =>
                      act('guestQueue', { enabled: e.target.checked })
                    }
                  />
                }
                label={translate('connect.guestQueue')}
              />
            </>
          )}
          <Button variant="outlined" onClick={() => act('leave')}>
            {translate(session.isHost ? 'connect.end' : 'connect.leave')}
          </Button>
        </>
      )}
    </div>
  )
}

const ConnectPanel = ({ remote, playing, onTransfer }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const { panelOpen, devices, session } = useSelector((s) => s.connect)
  const activeId = remote ? remote.id : playing ? deviceId : null
  const close = () => dispatch(connectUi({ panelOpen: false }))
  const sorted = [...devices].sort(
    (a, b) => (b.id === deviceId) - (a.id === deviceId),
  )
  const guest = session && !session.isHost

  return (
    <Drawer
      anchor="right"
      open={panelOpen}
      onClose={close}
      classes={{ paper: classes.paper }}
      style={{ zIndex: 1400 }}
    >
      <div className={classes.head}>
        <Typography variant="h6">{translate('connect.title')}</Typography>
        <IconButton aria-label={translate('ra.action.close')} onClick={close}>
          <CloseIcon />
        </IconButton>
      </div>
      <List disablePadding>
        {sorted.map((d) => {
          const Icon = d.kind === 'phone' ? SmartphoneIcon : ComputerIcon
          const active = d.id === activeId ? classes.active : undefined
          const what = d.state?.songId && `${d.state.title} • ${d.state.artist}`
          return (
            <ListItem
              button
              key={d.id}
              className={classes.device}
              disabled={guest}
              onClick={() => onTransfer(d.id)}
            >
              <ListItemIcon className={active}>
                <Icon />
              </ListItemIcon>
              <ListItemText
                classes={{ primary: active }}
                primary={
                  d.id === deviceId ? translate('connect.thisDevice') : d.name
                }
                secondary={what}
              />
            </ListItem>
          )
        })}
      </List>
      {devices.length < 2 && (
        <Typography variant="body2" color="textSecondary">
          {translate('connect.noOthers')}
        </Typography>
      )}
      <Sessions classes={classes} />
    </Drawer>
  )
}

export default ConnectPanel
