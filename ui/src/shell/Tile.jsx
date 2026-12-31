import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
import { Artwork } from '../common/Artwork'
import { ellipsis } from './pageStyles'

const useStyles = makeStyles((theme) => ({
  grid: {
    display: 'grid',
    gap: 10,
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    [theme.breakpoints.down('sm')]: {
      gap: 8,
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
  },
  tile: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    height: 60,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: theme.palette.background.paper,
    '&:hover': { backgroundColor: theme.palette.action.selected },
    [theme.breakpoints.down('sm')]: { height: 52 },
    '@media (hover: hover)': {
      '& $play': { opacity: 0 },
      '&:hover $play, &:focus-within $play': { opacity: 1 },
    },
  },
  link: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    color: 'inherit',
    textDecoration: 'none',
  },
  cover: {
    height: '100%',
    aspectRatio: '1',
    flexShrink: 0,
    backgroundColor: theme.palette.action.selected,
  },
  text: { minWidth: 0, flex: 1, paddingRight: 8 },
  name: { ...ellipsis, fontSize: 14, lineHeight: '20px', fontWeight: 600 },
  sub: {
    ...ellipsis,
    fontSize: 13,
    lineHeight: '18px',
    color: theme.palette.text.secondary,
    [theme.breakpoints.down('sm')]: { display: 'none' },
  },
  play: {
    width: 36,
    height: 36,
    marginRight: 10,
    padding: 0,
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
    transition: 'opacity 140ms',
    '&:hover': { backgroundColor: theme.palette.primary.main },
    [theme.breakpoints.down('sm')]: { display: 'none' },
  },
}))

// A small cover with its name beside it, for getting back to something quickly.
export const Tile = ({ record, to, name, sub, onPlay }) => {
  const classes = useStyles()
  const translate = useTranslate()
  return (
    <div className={classes.tile}>
      <Link to={to} className={classes.link}>
        <Artwork record={record} square size={150} className={classes.cover} />
        <span className={classes.text}>
          <span className={classes.name} title={name}>
            {name}
          </span>
          <span className={classes.sub}>{sub}</span>
        </span>
      </Link>
      {onPlay && (
        <IconButton
          className={classes.play}
          aria-label={translate('shell.playNamed', { name })}
          onClick={onPlay}
        >
          <PlayArrowIcon />
        </IconButton>
      )}
    </div>
  )
}

export const TileGrid = ({ children }) => (
  <div className={useStyles().grid}>{children}</div>
)
