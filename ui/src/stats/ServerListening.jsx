import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePermissions } from 'react-admin'
import { Button } from '@material-ui/core'
import { formatDuration2 } from '../utils'
import { BarList } from './charts'
import Listening from './Listening'
import { Card, Loaded } from './parts'
import { useFormats, useStyles } from './shared'

const USERS_SHOWN = 10

const Users = ({ users, f }) => {
  const classes = useStyles()
  const [all, setAll] = useState(false)
  const note = (u) =>
    u.plays === 0
      ? f.t('server.neverPlayed')
      : [
          formatDuration2(Math.round(u.duration / 60) * 60),
          u.lastPlayed > 0 &&
            f.t('server.lastPlayed', {
              date: f.period.day[0](new Date(u.lastPlayed * 1000)),
            }),
        ]
          .filter(Boolean)
          .join(', ')
  return (
    <div className={`${classes.row} ${classes.wide}`}>
      <Card title={f.t('server.users')} note={f.t('server.usersNote')}>
        <BarList
          rows={(all ? users : users.slice(0, USERS_SHOWN)).map((u) => ({
            key: u.id,
            name: u.name,
            note: note(u),
            value: u.plays,
            text: f.int(u.plays),
            to: `/admin/listening/${u.id}`,
          }))}
        />
        {!all && users.length > USERS_SHOWN && (
          <Button size="small" onClick={() => setAll(true)}>
            {f.t('server.showAll', { count: f.int(users.length) })}
          </Button>
        )}
      </Card>
    </div>
  )
}

const ServerListening = ({ userId }) => {
  const classes = useStyles()
  const f = useFormats()
  const { permissions, loaded } = usePermissions()

  if (loaded && permissions !== 'admin') {
    return (
      <div className={classes.root}>
        <p className={classes.message}>{f.t('server.adminOnly')}</p>
      </div>
    )
  }
  const path = userId
    ? `/stats/listening?user=${encodeURIComponent(userId)}`
    : '/stats/listening'
  return (
    <div className={classes.root}>
      <Loaded key={path} path={path} f={f}>
        {({ users, listening }) => {
          const user = users.find((u) => u.id === userId)
          return (
            <>
              <h1 className={classes.title}>
                {userId
                  ? user?.name || f.t('server.unknownUser')
                  : f.t('server.name')}
              </h1>
              <p className={classes.summary}>
                {userId ? (
                  <Link to="/admin/listening" className={classes.back}>
                    {f.t('server.back')}
                  </Link>
                ) : (
                  f.t('server.description')
                )}
              </p>
              {!userId && <Users users={users} f={f} />}
              {(!userId || user) && <Listening listening={listening} f={f} />}
            </>
          )
        }}
      </Loaded>
    </div>
  )
}

export default ServerListening
