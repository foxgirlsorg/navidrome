import React from 'react'
import { useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { useScrollRestoration } from '../common'
import AlbumShelf from './AlbumShelf'
import { pageStyles } from './pageStyles'
import Section from './Section'
import SpineShelf from './SpineShelf'
import { Tile, TileGrid } from './Tile'
import { usePlay } from './usePlay'
import { useRecords } from './useRecords'

const useStyles = makeStyles(pageStyles)

// Sort and filter values mirror the album lists in ../album/albumLists.jsx,
// so each shelf shows exactly what its matching list route shows.
const lists = {
  recentlyPlayed: {
    sort: { field: 'play_date', order: 'DESC' },
    filter: { recently_played: true },
    perPage: 15,
  },
  recentlyAdded: {
    sort: { field: 'recently_added', order: 'DESC' },
    perPage: 15,
  },
  mostPlayed: {
    sort: { field: 'play_count', order: 'DESC' },
    filter: { recently_played: true },
    perPage: 12,
  },
  random: { sort: { field: 'random', order: 'ASC' }, perPage: 12 },
}
const recentPlaylists = {
  sort: { field: 'updated_at', order: 'DESC' },
  perPage: 8,
}

const Home = () => {
  const classes = useStyles()
  const translate = useTranslate()
  const play = usePlay()
  const played = useRecords('album', lists.recentlyPlayed).data
  const added = useRecords('album', lists.recentlyAdded).data
  const most = useRecords('album', lists.mostPlayed).data
  const random = useRecords('album', lists.random).data
  const playlists = useRecords('playlist', recentPlaylists).data
  useScrollRestoration(!!added)
  const title = (key) => translate(`resources.album.lists.${key}`)

  if (added && !added.length) {
    return (
      <div className={classes.page}>
        <h1 className={classes.heading}>{translate('shell.homeTitle')}</h1>
        <p className={classes.empty}>{translate('shell.emptyLibrary')}</p>
      </div>
    )
  }

  // Nothing played yet: the shelf starts with what is new.
  const fresh = played && !played.length
  return (
    <div className={classes.page}>
      <h1 className={classes.heading}>
        {translate(fresh ? 'shell.newOnShelf' : 'shell.backOnShelf')}
      </h1>
      <SpineShelf albums={fresh ? added : played} />
      {!!playlists?.length && (
        <Section title={translate('shell.jumpBackIn')} to="/playlist">
          <TileGrid>
            {playlists.map((p) => (
              <Tile
                key={p.id}
                record={p}
                to={`/playlist/${p.id}/show`}
                name={p.name}
                sub={translate('shell.songs', { smart_count: p.songCount })}
                onPlay={() => play.all('playlist', p.id)}
              />
            ))}
          </TileGrid>
        </Section>
      )}
      {!fresh && (
        <AlbumShelf
          title={title('recentlyAdded')}
          to="/album/recentlyAdded"
          albums={added}
        />
      )}
      <AlbumShelf
        title={title('mostPlayed')}
        to="/album/mostPlayed"
        albums={most}
      />
      <AlbumShelf title={title('random')} to="/album/random" albums={random} />
    </div>
  )
}

export default Home
