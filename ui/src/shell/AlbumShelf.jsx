import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { useIsBlocked } from '../blocked/useBlocked'
import { Artwork } from '../common/Artwork'
import { PlayButton } from '../common/PlayButton'
import { averageColor } from './useCoverTint'

const easing = 'cubic-bezier(.2,.7,.2,1)'

const useCardStyles = makeStyles((theme) => ({
  card: {
    position: 'relative',
    flex: '0 0 auto',
    width: 168,
    scrollSnapAlign: 'start',
    [theme.breakpoints.down('xs')]: {
      width: 140,
    },
    '@media (hover: hover)': {
      '&:hover $playButton, &:focus-within $playButton': {
        opacity: 1,
      },
    },
  },
  featured: {
    width: 232,
    [theme.breakpoints.down('xs')]: { width: 180 },
    '& $name': { fontSize: 18, lineHeight: '24px', fontWeight: 600 },
    '& $artist': { fontSize: 14 },
  },
  spine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '17%',
    boxSizing: 'border-box',
    padding: '10px 0',
    borderRadius: '4px 0 0 4px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    fontSize: 10,
    fontWeight: 600,
    pointerEvents: 'none',
  },
  spineName: {
    flex: 1,
    minHeight: 0,
    writingMode: 'vertical-rl',
    fontSize: 14,
    lineHeight: '18px',
    textAlign: 'center',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  coverWrap: {
    position: 'relative',
    width: '100%',
  },
  coverLink: {
    display: 'block',
    borderRadius: 4,
  },
  cover: {
    width: '100%',
    aspectRatio: '1',
    borderRadius: 4,
  },
  playButton: {
    display: 'none',
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 40,
    height: 40,
    padding: 0,
    borderRadius: '50%',
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
    boxShadow: 'none',
    opacity: 0,
    transform: 'translateY(8px)',
    transition: `opacity 200ms ${easing}, transform 200ms ${easing}`,
    '&:hover': {
      backgroundColor: theme.palette.primary.main,
      filter: 'brightness(1.08)',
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
    fontWeight: 500,
    lineHeight: '20px',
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

export const AlbumCard = ({ album, featured }) => {
  const classes = useCardStyles()
  const [color, setColor] = useState(null)
  const to = `/album/${album.id}/show`
  const artist = album.albumArtist || album.artist
  const isBlocked = useIsBlocked()
  return (
    <div
      className={`${classes.card} ${featured ? classes.featured : ''}`}
      style={isBlocked(album) ? { opacity: 0.4 } : undefined}
    >
      <div
        className={classes.coverWrap}
        onLoadCapture={
          featured ? (e) => setColor(averageColor(e.target)) : undefined
        }
      >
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
        {color && (
          <div
            className={classes.spine}
            aria-hidden="true"
            style={{
              backgroundColor: `rgb(${color.join(',')})`,
              // Dark text on light bands, light text on dark ones
              color:
                color[0] * 0.299 + color[1] * 0.587 + color[2] * 0.114 > 110
                  ? '#141210'
                  : '#ffffff',
            }}
          >
            <span>{album.maxYear || ''}</span>
            <span className={classes.spineName}>{album.name}</span>
            <span />
          </div>
        )}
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
  featured: PropTypes.bool,
}

const useShelfStyles = makeStyles((theme) => ({
  root: {
    marginBottom: theme.spacing(3),
  },
  header: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    padding: '0 20px',
    marginBottom: theme.spacing(1),
  },
  title: {
    margin: 0,
    fontSize: 18,
    lineHeight: '24px',
    fontWeight: 600,
    letterSpacing: '-0.01em',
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
    gap: 14,
    overflowX: 'auto',
    overflowY: 'hidden',
    scrollSnapType: 'x proximity',
    padding: '0 20px',
    scrollPaddingLeft: '20px',
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    '&::-webkit-scrollbar': {
      display: 'none',
    },
  },
  skeleton: {
    flex: '0 0 auto',
    width: 168,
    [theme.breakpoints.down('xs')]: {
      width: 140,
    },
  },
  skeletonBox: {
    width: '100%',
    aspectRatio: '1',
    borderRadius: 4,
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
const AlbumShelf = ({ title, to, albums, featured }) => {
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
          : albums.map((album) => (
              <AlbumCard key={album.id} album={album} featured={featured} />
            ))}
      </div>
    </section>
  )
}

AlbumShelf.propTypes = {
  title: PropTypes.string.isRequired,
  to: PropTypes.string.isRequired,
  albums: PropTypes.arrayOf(PropTypes.object),
  featured: PropTypes.bool,
}

export default AlbumShelf
