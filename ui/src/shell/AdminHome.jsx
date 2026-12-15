import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { Typography } from '@material-ui/core'
import { lighten, makeStyles } from '@material-ui/core/styles'
import { adminItems } from './adminItems'

const descriptions = {
  users: 'Create accounts and manage who is an admin.',
  libraries: 'Choose which folders Navidrome scans.',
  storage: 'Connect S3-compatible object storage for your music.',
  auth: 'Let people sign in with Google, GitHub, OIDC and map groups to admin.',
  branding:
    'Site name, logo, cover placeholders, accent colour and default layout.',
  settings: 'Every option normally set with environment variables.',
}

const useStyles = makeStyles((theme) => {
  const base = theme.palette.background.paper
  return {
    root: {
      padding: theme.spacing(2),
    },
    title: {
      marginBottom: theme.spacing(2),
      fontWeight: 700,
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
      gap: 16,
    },
    card: {
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing(1),
      padding: theme.spacing(2),
      borderRadius: 8,
      backgroundColor: base,
      color: theme.palette.text.primary,
      textDecoration: 'none',
      '&:hover': {
        backgroundColor: lighten(base, 0.04),
      },
    },
    icon: {
      fontSize: 32,
      color: theme.palette.primary.main,
    },
    name: {
      fontSize: 16,
      fontWeight: 700,
    },
    description: {
      fontSize: 14,
      color: theme.palette.text.secondary,
    },
  }
})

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
