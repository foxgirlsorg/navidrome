import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import {
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { BackIcon } from './icons'
import { adminItems } from './adminItems'

const useStyles = makeStyles((theme) => ({
  heading: {
    display: 'flex',
    alignItems: 'center',
    height: 34,
    margin: '14px 4px 0',
    padding: '0 12px',
    fontSize: 13,
    color: theme.palette.text.secondary,
  },
  item: {
    height: 32,
    gap: 12,
    margin: '1px 4px',
    padding: '0 12px',
    width: 'auto',
    borderRadius: 8,
    color: theme.palette.text.secondary,
    '& span': { fontSize: 14, fontWeight: 500 },
    '&:hover': {
      color: theme.palette.text.primary,
      backgroundColor: theme.palette.action.hover,
    },
  },
  selected: {
    color: theme.palette.text.primary,
    '& span': { fontWeight: 600 },
  },
  icon: {
    minWidth: 0,
    color: 'inherit',
    '& svg': { fontSize: 16 },
  },
}))

const AdminNav = ({ onNavigate }) => {
  const classes = useStyles()
  const location = useLocation()
  const translate = useTranslate()

  const label = (item) => translate(`admin.nav.${item.key}`, { _: item.label })

  return (
    <nav>
      <Typography component="div" className={classes.heading}>
        {translate('admin.nav.heading', { _: 'Admin' })}
      </Typography>
      <List component="div" disablePadding>
        {adminItems.map((item) => {
          const selected = item.match(location.pathname)
          const Icon = item.icon
          return (
            <ListItem
              key={item.key}
              button
              component={Link}
              to={item.to}
              onClick={() => onNavigate?.()}
              className={`${classes.item} ${selected ? classes.selected : ''}`}
            >
              <ListItemIcon className={classes.icon}>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={label(item)} />
            </ListItem>
          )
        })}
      </List>
      <List component="div" disablePadding>
        <ListItem
          button
          component={Link}
          to="/"
          onClick={() => onNavigate?.()}
          className={classes.item}
        >
          <ListItemIcon className={classes.icon}>
            <BackIcon />
          </ListItemIcon>
          <ListItemText
            primary={translate('admin.nav.backToMusic', {
              _: 'Back to music',
            })}
          />
        </ListItem>
      </List>
    </nav>
  )
}

export default AdminNav
