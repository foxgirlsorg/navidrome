import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { Typography } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { adminItems } from './adminItems'

const descriptions = {
  users: 'Create accounts and manage who is an admin.',
  listening: 'See what everyone on this server plays.',
  libraries: 'Choose which folders Navidrome scans.',
  storage: 'Connect S3-compatible object storage for your music.',
  auth: 'Let people sign in with Google, GitHub, OIDC and map groups to admin.',
  branding:
    'Site name, logo, cover placeholders, accent colour and default layout.',
  'share-page': 'Choose what people see when you share music with them.',
  plugins: 'Turn plugins on or off and change their settings.',
  settings: 'Every option normally set with environment variables.',
}

const useStyles = makeStyles((theme) => ({
  root: {
    padding: '0 20px 20px',
  },
  title: {
    margin: '0 0 20px',
    fontSize: 28,
    lineHeight: '34px',
    fontWeight: 600,
    letterSpacing: '-0.02em',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: 14,
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    padding: 16,
    borderRadius: 8,
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.primary,
    textDecoration: 'none',
    transition: 'background-color 120ms',
    '&:hover': {
      backgroundColor: theme.palette.action.selected,
    },
  },
  icon: {
    fontSize: 20,
    marginBottom: 8,
    color: theme.palette.text.primary,
  },
  name: {
    fontSize: 14,
    lineHeight: '20px',
    fontWeight: 600,
  },
  description: {
    fontSize: 13,
    lineHeight: '18px',
    color: theme.palette.text.secondary,
  },
}))

const AdminHome = () => {
  const classes = useStyles()
  const translate = useTranslate()
  const cards = adminItems.filter((item) => item.key !== 'overview')

  return (
    <div className={classes.root}>
      <Typography variant="h5" component="h1" className={classes.title}>
        {translate('admin.home.title', { _: 'Administration' })}
      </Typography>
      <div className={classes.grid}>
        {cards.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.key} to={item.to} className={classes.card}>
              <Icon className={classes.icon} />
              <span className={classes.name}>
                {translate(`admin.nav.${item.key}`, { _: item.label })}
              </span>
              <span className={classes.description}>
                {translate(`admin.home.${item.key}Description`, {
                  _: descriptions[item.key],
                })}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export default AdminHome
