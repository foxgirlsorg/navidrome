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
import { lighten, makeStyles } from '@material-ui/core/styles'
import ArrowBackIcon from '@material-ui/icons/ArrowBack'
import { adminItems } from './adminItems'

const useStyles = makeStyles((theme) => {
  const base = theme.palette.background.paper
  return {
    heading: {
      fontSize: 18,
      fontWeight: 700,
      padding: theme.spacing(2, 2, 1),
    },
    item: {
      height: 44,
      borderRadius: 8,
      margin: theme.spacing(0.5, 1),
      color: theme.palette.text.primary,
      '&:hover': {
        backgroundColor: lighten(base, 0.04),
      },
    },
    selected: {
      backgroundColor: lighten(base, 0.08),
    },
    icon: {
      minWidth: 36,
      color: 'inherit',
    },
    iconSelected: {
      color: theme.palette.primary.main,
    },
  }
})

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
              <ListItemIcon
                className={`${classes.icon} ${selected ? classes.iconSelected : ''}`}
              >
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
            <ArrowBackIcon />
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
