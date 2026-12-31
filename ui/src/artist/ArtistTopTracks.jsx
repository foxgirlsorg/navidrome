import React from 'react'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { makeStyles } from '@material-ui/core/styles'
import { pageStyles } from '../shell/pageStyles'
import Section from '../shell/Section'
import TrackList from '../shell/TrackList'
import { useRecords } from '../shell/useRecords'

const useStyles = makeStyles((theme) => ({
  ...pageStyles(theme),
  root: {
    margin: '-16px 0 0',
    padding: '0 24px',
    [theme.breakpoints.down('sm')]: { padding: '0 16px' },
  },
  albums: {
    margin: '32px 24px 4px',
    [theme.breakpoints.down('sm')]: { margin: '32px 16px 4px' },
  },
}))

// The artist's songs you play most, or some of them when you have not played any.
const ArtistTopTracks = ({ id }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const { data } = useRecords('song', {
    sort: { field: 'play_count', order: 'DESC' },
    filter: { artists_id: [id], missing: false },
    perPage: 5,
  })
  if (!data?.length) return null
  const played = data.filter((s) => s.playCount > 0)
  return (
    <div className={classes.root}>
      <Section
        title={
          played.length
            ? translate('shell.mostPlayedByYou')
            : translate('resources.song.name', { smart_count: 2 })
        }
      >
        <TrackList
          songs={played.length ? played : data}
          numbered
          sub="album"
          end={
            played.length
              ? (s) => translate('shell.plays', { smart_count: s.playCount })
              : undefined
          }
        />
      </Section>
    </div>
  )
}

export const ArtistAlbumsTitle = () => {
  const classes = useStyles()
  const translate = useTranslate()
  return (
    <h2 className={clsx(classes.sectionTitle, classes.albums)}>
      {translate('resources.album.name', { smart_count: 2 })}
    </h2>
  )
}

export default ArtistTopTracks
