import React, { useEffect, useState } from 'react'
import { useDataProvider, useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import AlbumShelf from './AlbumShelf'

// Sort and filter values mirror the album lists in ../album/albumLists.jsx,
// so each shelf shows exactly what its matching list route shows.
const shelfConfigs = [
  {
    key: 'recentlyAdded',
    title: 'resources.album.lists.recentlyAdded',
    fallback: 'Recently Added',
    sort: { field: 'recently_added', order: 'DESC' },
    filter: {},
  },
  {
    key: 'recentlyPlayed',
    title: 'resources.album.lists.recentlyPlayed',
    fallback: 'Recently Played',
    sort: { field: 'play_date', order: 'DESC' },
    filter: { recently_played: true },
  },
  {
    key: 'mostPlayed',
    title: 'resources.album.lists.mostPlayed',
    fallback: 'Most Played',
    sort: { field: 'play_count', order: 'DESC' },
    filter: { recently_played: true },
  },
  {
    key: 'random',
    title: 'resources.album.lists.random',
    fallback: 'Random',
    sort: { field: 'random', order: 'ASC' },
    filter: {},
  },
]

const useStyles = makeStyles((theme) => ({
  root: {
    paddingTop: 0,
    paddingBottom: theme.spacing(3),
  },
  heading: {
    margin: `0 20px 20px`,
    fontSize: 28,
    lineHeight: '34px',
    fontWeight: 600,
    letterSpacing: '-0.02em',
    color: theme.palette.text.primary,
  },
  empty: {
    margin: `${theme.spacing(6)}px ${theme.spacing(3)}px`,
    fontSize: 16,
    color: theme.palette.text.secondary,
  },
}))

const Home = () => {
  const classes = useStyles()
  const translate = useTranslate()
  const dataProvider = useDataProvider()
  // null while loading; otherwise one album array per shelf, in shelfConfigs order.
  const [results, setResults] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all(
      shelfConfigs.map((shelf) =>
        dataProvider
          .getList('album', {
            pagination: { page: 1, perPage: 12 },
            sort: shelf.sort,
            filter: shelf.filter,
          })
          .then((response) => response?.data || [])
          // A failing shelf is hidden rather than failing the whole page.
          .catch(() => []),
      ),
    ).then((all) => {
      if (active) setResults(all)
    })
    return () => {
      active = false
    }
  }, [dataProvider])

  const allEmpty =
    results !== null && results.every((albums) => albums.length === 0)

  const featured = results?.findIndex((albums) => albums.length > 0)

  return (
    <div className={classes.root}>
      <h1 className={classes.heading}>
        {translate('shell.home', { _: 'Home' })}
      </h1>
      {shelfConfigs.map((shelf, index) => (
        <AlbumShelf
          key={shelf.key}
          title={translate(shelf.title, { _: shelf.fallback })}
          to={`/album/${shelf.key}`}
          albums={results === null ? undefined : results[index]}
          featured={index === featured}
        />
      ))}
      {allEmpty && (
        <p className={classes.empty}>
          {translate('shell.home.empty', {
            _: 'Your library is empty. Add music and run a scan.',
          })}
        </p>
      )}
    </div>
  )
}

export default Home
