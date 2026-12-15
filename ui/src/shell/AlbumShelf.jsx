import React from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { Artwork } from '../common/Artwork'
import { PlayButton } from '../common/PlayButton'

const easing = 'cubic-bezier(.2,.7,.2,1)'

const useCardStyles = makeStyles((theme) => ({
  card: {
    position: 'relative',
    flex: '0 0 auto',
    width: 160,
    padding: 8,
    borderRadius: 8,
    scrollSnapAlign: 'start',
    boxSizing: 'border-box',
    [theme.breakpoints.down('xs')]: {
      width: 140,
    },
    '@media (hover: hover)': {
      '&:hover': {
        backgroundColor: theme.palette.action.hover,
      },
      '&:hover $playButton, &:focus-within $playButton': {
        opacity: 1,
      },
    },
    '@media (hover: hover) and (prefers-reduced-motion: no-preference)': {
      '&:hover $cover': {
        transform: 'translateY(-4px)',
      },
    },
  },
  coverWrap: {
    position: 'relative',
    width: '100%',
  },
  coverLink: {
    display: 'block',
    borderRadius: 8,
  },
  cover: {
    width: '100%',
    aspectRatio: '1',
    borderRadius: 8,
    transition: `transform 200ms ${easing}`,
    '@media (prefers-reduced-motion: reduce)': {
      transition: 'none',
    },
  },
  playButton: {
    display: 'none',
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 44,
    height: 44,
    padding: 0,
    borderRadius: '50%',
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
    boxShadow: 'none',
    opacity: 0,
    transform: 'translateY(8px)',
    transition: `opacity 200ms ${easing}, transform 200ms ${easing}`,
    '&:hover': {
      backgroundColor: theme.palette.primary.dark,
    },
    '@media (hover: hover)': {
      display: 'inline-flex',
    },
    '@media (hover: hover) and (prefers-reduced-motion: no-preference)': {
      '$card:hover &, $card:focus-within &': {
        transform: 'translateY(0)',
      },
    },
    '@media (prefers-reduced-motion: reduce)': {
      transition: 'none',
      transform: 'none',
    },
  },
  name: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: 700,
    lineHeight: 1.4,
    color: theme.palette.text.primary,
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
  },
  artist: {
    fontSize: 13,
    lineHeight: 1.4,
    color: theme.palette.text.secondary,
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
  },
  textLink: {
    display: 'block',
    minWidth: 0,
    textDecoration: 'none',
    color: 'inherit',
  },
}))

export const AlbumCard = ({ album }) => {
  const classes = useCardStyles()
  const to = `/album/${album.id}/show`
  const artist = album.albumArtist || album.artist
  return (
    <div className={classes.card}>
      <div className={classes.coverWrap}>
        <Link
          to={to}
          tabIndex={-1}
          aria-hidden="true"
          className={classes.coverLink}
        >
          <Artwork
            record={album}
            square
            className={classes.cover}
            title={album.name}
          />
        </Link>
        <PlayButton record={album} className={classes.playButton} />
      </div>
      <Link to={to} className={classes.textLink}>
        <div className={classes.name} title={album.name}>
          {album.name}
        </div>
        <div className={classes.artist} title={artist}>
          {artist}
        </div>
      </Link>
    </div>
  )
}

AlbumCard.propTypes = {
  album: PropTypes.object.isRequired,
}

const useShelfStyles = makeStyles((theme) => ({
  root: {
    marginBottom: theme.spacing(4),
  },
  header: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    padding: `0 ${theme.spacing(3)}px`,
    marginBottom: theme.spacing(1),
  },
  title: {
    margin: 0,
    fontSize: 22,
    fontWeight: 700,
    color: theme.palette.text.primary,
  },
  showAll: {
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.secondary,
    textDecoration: 'none',
    '&:hover': {
      color: theme.palette.text.primary,
      textDecoration: 'underline',
    },
  },
  scroller: {
    display: 'flex',
    gap: 16,
    overflowX: 'auto',
    overflowY: 'hidden',
    scrollSnapType: 'x proximity',
    padding: `4px ${theme.spacing(2)}px`,
    scrollPaddingLeft: `${theme.spacing(2)}px`,
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    '&::-webkit-scrollbar': {
      display: 'none',
    },
  },
  skeleton: {
    flex: '0 0 auto',
    width: 160,
    padding: 8,
    boxSizing: 'border-box',
    [theme.breakpoints.down('xs')]: {
      width: 140,
    },
  },
  skeletonBox: {
    width: '100%',
    aspectRatio: '1',
    borderRadius: 8,
    backgroundColor: theme.palette.action.hover,
    animation: '$shelfFade 1.2s ease-in-out infinite',
    '@media (prefers-reduced-motion: reduce)': {
      animation: 'none',
    },
  },
  '@keyframes shelfFade': {
    '0%': { opacity: 0.4 },
    '50%': { opacity: 1 },
    '100%': { opacity: 0.4 },
  },
}))

const skeletonCount = 6

// albums === undefined means "still loading": a skeleton row is shown.
// An empty array hides the whole shelf.
const AlbumShelf = ({ title, to, albums }) => {
  const classes = useShelfStyles()
  const translate = useTranslate()

  if (Array.isArray(albums) && albums.length === 0) {
    return null
  }

  const loading = albums === undefined

  return (
    <section className={classes.root}>
      <div className={classes.header}>
        <h2 className={classes.title}>{title}</h2>
        <Link to={to} className={classes.showAll}>
          {translate('shell.home.showAll', { _: 'Show all' })}
        </Link>
      </div>
      <div className={classes.scroller}>
        {loading
          ? Array.from({ length: skeletonCount }, (_, i) => (
              <div key={i} className={classes.skeleton} aria-hidden="true">
                <div className={classes.skeletonBox} />
              </div>
            ))
          : albums.map((album) => <AlbumCard key={album.id} album={album} />)}
      </div>
    </section>
  )
}

AlbumShelf.propTypes = {
  title: PropTypes.string.isRequired,
  to: PropTypes.string.isRequired,
  albums: PropTypes.arrayOf(PropTypes.object),
}

export default AlbumShelf
