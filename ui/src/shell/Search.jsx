import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslate, Title as RaTitle } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { Title, useScrollRestoration } from '../common'
import { Artwork } from '../common/Artwork'
import { useNarrow } from '../playerbar/usePlayerBar'
import { AlbumCard } from './AlbumShelf'
import { ellipsis, pageStyles } from './pageStyles'
import SearchField from './SearchField'
import { searchText } from './searchPath'
import Section from './Section'
import { Tile, TileGrid } from './Tile'
import TrackList from './TrackList'
import { usePlay } from './usePlay'
import { useRecords } from './useRecords'

const KINDS = ['song', 'artist', 'album', 'playlist']
const FEW = { song: 5, artist: 6, album: 12, playlist: 8 }
const MANY = 60

const useStyles = makeStyles((theme) => ({
  ...pageStyles(theme),
  field: { marginBottom: 12 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 36,
    padding: '0 16px',
    border: 0,
    borderRadius: 18,
    font: 'inherit',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.background.paper,
    '&:hover': { backgroundColor: theme.palette.action.selected },
    '&[aria-pressed="true"]': {
      color: theme.palette.background.default,
      backgroundColor: theme.palette.text.primary,
    },
  },
  cards: {
    display: 'grid',
    gap: '24px 20px',
    gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))',
    '& > *': { width: 'auto' },
  },
  artist: {
    display: 'block',
    color: 'inherit',
    textDecoration: 'none',
    textAlign: 'center',
  },
  face: { width: '100%', aspectRatio: '1', borderRadius: '50%' },
  name: { ...ellipsis, marginTop: 8, fontSize: 14, fontWeight: 600 },
}))

const useSearch = (kind, field, sort, text, only) =>
  useRecords(kind, {
    sort: { field: sort, order: 'ASC' },
    filter: { [field]: text },
    perPage: only === kind ? MANY : FEW[kind],
    skip: !text || (only && only !== kind),
  }).data

const Results = ({ text, only, setOnly }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const play = usePlay()
  const songs = useSearch('song', 'title', 'title', text, only)
  const artists = useSearch('artist', 'name', 'name', text, only)
  const albums = useSearch('album', 'name', 'name', text, only)
  const playlists = useSearch('playlist', 'q', 'name', text, only)
  const found = {
    song: songs,
    artist: artists,
    album: albums,
    playlist: playlists,
  }
  const kinds = only ? [only] : KINDS
  const loading = kinds.some((k) => !found[k])

  if (!loading && kinds.every((k) => !found[k].length)) {
    return (
      <p className={classes.empty}>{translate('shell.noResults', { text })}</p>
    )
  }

  const section = (kind, children) =>
    kinds.includes(kind) &&
    !!found[kind]?.length && (
      <Section
        title={translate(`resources.${kind}.name`, { smart_count: 2 })}
        onMore={
          !only && found[kind].length >= FEW[kind]
            ? () => setOnly(kind)
            : undefined
        }
      >
        {children()}
      </Section>
    )

  return (
    <>
      {section('song', () => (
        <TrackList songs={songs} album />
      ))}
      {section('artist', () => (
        <div className={classes.cards}>
          {artists.map((a) => (
            <Link
              key={a.id}
              to={`/artist/${a.id}/show`}
              className={classes.artist}
            >
              <Artwork record={a} size={300} square className={classes.face} />
              <span className={classes.name}>{a.name}</span>
            </Link>
          ))}
        </div>
      ))}
      {section('album', () => (
        <div className={classes.cards}>
          {albums.map((a) => (
            <AlbumCard key={a.id} album={a} />
          ))}
        </div>
      ))}
      {section('playlist', () => (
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
      ))}
    </>
  )
}

const Search = () => {
  const classes = useStyles()
  const translate = useTranslate()
  const narrow = useNarrow()
  const text = searchText(useLocation().search)
  useScrollRestoration()
  const [only, setOnly] = useState(null)
  useEffect(() => setOnly(null), [text])
  const chip = (kind, label) => (
    <button
      key={label}
      type="button"
      className={classes.chip}
      aria-pressed={only === kind}
      onClick={() => setOnly(kind)}
    >
      {label}
    </button>
  )
  return (
    <div className={classes.page}>
      <RaTitle title={<Title subTitle="shell.search" />} />
      <h1 className={classes.heading}>
        {text && !narrow
          ? translate('shell.resultsFor', { text })
          : translate('shell.search')}
      </h1>
      {narrow && (
        <div className={classes.field}>
          <SearchField autoFocus={!text} />
        </div>
      )}
      {text ? (
        <>
          <div className={classes.chips}>
            {chip(null, translate('shell.all'))}
            {KINDS.map((k) =>
              chip(k, translate(`resources.${k}.name`, { smart_count: 2 })),
            )}
          </div>
          <Results text={text} only={only} setOnly={setOnly} />
        </>
      ) : (
        <p className={classes.empty}>{translate('shell.searchHint')}</p>
      )}
    </div>
  )
}

export default Search
