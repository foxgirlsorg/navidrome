import React, { useState } from 'react'
import { useTranslate, Title as RaTitle } from 'react-admin'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import FavoriteIcon from '@material-ui/icons/Favorite'
import PlayArrowIcon from '@material-ui/icons/PlayArrow'
import { Title, useScrollRestoration } from '../common'
import { formatDuration2 } from '../utils'
import { ShuffleIcon } from './icons'
import { pageStyles } from './pageStyles'
import TrackList from './TrackList'
import { usePlay } from './usePlay'
import { useRecords } from './useRecords'

const STEP = 200
// The newest like first. Every song is loaded, as Play and Shuffle take them all.
const query = {
  sort: { field: 'starred_at', order: 'DESC' },
  filter: { starred: true },
  perPage: 0,
}

const useStyles = makeStyles((theme) => ({
  ...pageStyles(theme),
  head: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 28,
    marginTop: -64,
    padding: '88px 24px 28px',
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
    [theme.breakpoints.down('sm')]: {
      marginTop: -56,
      padding: '64px 16px 20px',
    },
  },
  mark: {
    width: 224,
    height: 224,
    flexShrink: 0,
    display: 'grid',
    placeItems: 'center',
    borderRadius: 8,
    color: theme.palette.primary.main,
    backgroundColor: theme.palette.primary.contrastText,
    '& svg': { fontSize: 96 },
    [theme.breakpoints.down('sm')]: {
      width: 96,
      height: 96,
      '& svg': { fontSize: 44 },
    },
  },
  name: {
    margin: '0 0 8px',
    fontSize: 'clamp(28px, 4.2vw, 60px)',
    lineHeight: 1.08,
    fontWeight: 700,
    letterSpacing: '-0.03em',
  },
  count: { margin: 0, fontSize: 15, fontWeight: 600 },
  actions: { display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0' },
  big: { width: 56, height: 56, '& svg': { fontSize: 32 } },
}))

const LikedSongs = () => {
  const classes = useStyles()
  const translate = useTranslate()
  const play = usePlay()
  const { data: songs } = useRecords('song', query)
  useScrollRestoration(!!songs)
  const [shown, setShown] = useState(STEP)
  const name = translate('shell.liked')
  const seconds = songs?.reduce((sum, s) => sum + (s.duration || 0), 0)
  return (
    <>
      <RaTitle title={<Title subTitle="shell.liked" />} />
      <header className={classes.head}>
        <span className={classes.mark}>
          <FavoriteIcon />
        </span>
        <div>
          <h1 className={classes.name}>{name}</h1>
          <p className={classes.count}>
            {songs
              ? [
                  translate('shell.songs', { smart_count: songs.length }),
                  seconds && formatDuration2(seconds),
                ]
                  .filter(Boolean)
                  .join(', ')
              : '\u00a0'}
          </p>
        </div>
      </header>
      <div className={classes.page}>
        {songs && !songs.length && (
          <p className={classes.empty}>{translate('shell.noLiked')}</p>
        )}
        {!!songs?.length && (
          <>
            <div className={classes.actions}>
              <IconButton
                className={`${classes.play} ${classes.big}`}
                aria-label={translate('shell.playNamed', { name })}
                onClick={() => play.songs(songs)}
              >
                <PlayArrowIcon />
              </IconButton>
              <IconButton
                aria-label={translate('shell.shuffleNamed', { name })}
                title={translate('connect.shuffle')}
                onClick={() => play.shuffled(songs)}
              >
                <ShuffleIcon />
              </IconButton>
            </div>
            <TrackList songs={songs} shown={shown} numbered album />
            {songs.length > shown && (
              <button
                type="button"
                className={classes.more}
                onClick={() => setShown(shown + STEP)}
              >
                {translate('shell.showMore')}
              </button>
            )}
          </>
        )}
      </div>
    </>
  )
}

export default LikedSongs
