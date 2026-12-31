import React, { useMemo } from 'react'
import { formatBytes, formatDuration2 } from '../utils'
import { BarList, ColumnChart, LineChart } from './charts'
import Listening from './Listening'
import { Card, Figures, Loaded } from './parts'
import { periodPoints, useFormats, useStyles } from './shared'
import { fillGroups, foldRest, growth } from './statsData'

const LIST_ROWS = 6
const QUALITIES = ['hires', 'lossless', 'high', 'medium', 'low']
const CODEC_NAMES = { vorbis: 'Vorbis', opus: 'Opus', wavpack: 'WavPack' }

const Storage = ({ stats, f }) => {
  const classes = useStyles()
  const { storage } = stats
  const parts = [
    {
      key: 'music',
      size: stats.size,
      note: f.t('songCount', { smart_count: stats.songs }),
    },
  ]
  if (storage) {
    const sources = storage.imageSources
      .map(
        (s) => `${f.int(s.images)} ${f.t(`sources.${s.source || 'unused'}`)}`,
      )
      .join(', ')
    parts.push(
      { key: 'covers', size: storage.imagesSize, note: sources },
      { key: 'database', size: storage.databaseSize },
    )
  }
  const total = parts.reduce((acc, p) => acc + p.size, 0)
  return (
    <section className={classes.card}>
      <h3 className={classes.cardTitle}>{f.t('totalSize')}</h3>
      <p className={classes.total}>{formatBytes(total)}</p>
      <div className={classes.parts} aria-hidden="true">
        {parts
          .filter((p) => p.size > 0)
          .map((p) => (
            <div
              key={p.key}
              className={`${classes.part} ${classes[p.key]}`}
              style={{ flex: `${p.size / total} 1 0` }}
            />
          ))}
      </div>
      <ul className={classes.legend}>
        {parts.map((p) => (
          <li key={p.key} className={classes.legendRow}>
            <span className={`${classes.swatch} ${classes[p.key]}`} />
            <span>{f.t(p.key)}</span>
            <span className={classes.legendNote} title={p.note}>
              {p.note}
            </span>
            <span className={classes.number}>{formatBytes(p.size)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const Library = ({ stats, f }) => {
  const classes = useStyles()
  const songs = (n) => f.t('songCount', { smart_count: n })
  const added = useMemo(() => growth(stats.added), [stats.added])
  const sizeRows = (groups, name) =>
    foldRest(groups, LIST_ROWS, f.t('other')).map((g, i) => ({
      key: g.id || `${g.name}-${i}`,
      name: name(g),
      note: f.int(g.songs),
      value: g.size,
      text: formatBytes(g.size, 1),
    }))
  const songRows = (groups, to) =>
    groups.map((g) => ({
      key: g.id,
      name: g.name,
      value: g.songs,
      text: f.int(g.songs),
      to: to(g),
    }))
  const qualities = QUALITIES.map((key) => ({
    key,
    songs: stats.qualities.find((q) => q.name === key)?.songs || 0,
  }))
  const lengths = fillGroups(stats.lengths, 1, 0, 10)
  const average = stats.duration / stats.songs
  const unknownYear = stats.unknownYear
  const manyLibraries = stats.libraries.length > 1

  return (
    <>
      <div className={classes.row}>
        <Storage stats={stats} f={f} />
        <Figures
          items={[
            [f.t('songs'), f.int(stats.songs)],
            [f.t('albums'), f.int(stats.albums)],
            [f.t('artists'), f.int(stats.artists)],
            [f.t('genres'), f.int(stats.genres)],
            [f.t('playlists'), f.int(stats.playlists)],
            [
              f.t('playingTime'),
              formatDuration2(Math.round(stats.duration / 60) * 60),
            ],
          ]}
        />
      </div>
      {added.periods.length > 0 && (
        <div className={classes.row}>
          <Card title={f.t('added')} note={f.t(`per.${added.unit}`)}>
            <ColumnChart
              title={f.t('added')}
              points={periodPoints(added, 'songs', f)}
              format={songs}
              tickFormat={f.tick}
            />
          </Card>
          <Card title={f.t('growth')} note={f.t('growthNote')}>
            <LineChart
              title={f.t('growth')}
              points={periodPoints(added, 'total', f)}
              format={songs}
              tickFormat={f.tick}
            />
          </Card>
        </div>
      )}
      <div className={`${classes.row} ${manyLibraries ? classes.three : ''}`}>
        <Card title={f.t('formats')} note={f.t('songsAndSize')}>
          <BarList
            rows={sizeRows(
              stats.codecs,
              (g) =>
                CODEC_NAMES[g.name] ||
                (g.name === f.t('other') ? g.name : g.name.toUpperCase()) ||
                f.t('unknown'),
            )}
          />
        </Card>
        <Card title={f.t('quality')} note={f.t('shareOfSongs')}>
          <BarList
            rows={qualities.map((q) => ({
              key: q.key,
              name: f.t(`qualities.${q.key}`),
              value: q.songs,
              text: f.percent(q.songs / stats.songs),
            }))}
          />
        </Card>
        {manyLibraries && (
          <Card title={f.t('libraries')} note={f.t('songsAndSize')}>
            <BarList rows={sizeRows(stats.libraries, (g) => g.name)} />
          </Card>
        )}
      </div>
      <div className={classes.row}>
        <Card
          title={f.t('decades')}
          note={
            unknownYear > 0
              ? f.t('withoutYear', { smart_count: unknownYear })
              : f.t('songs')
          }
        >
          <ColumnChart
            title={f.t('decades')}
            points={fillGroups(stats.decades, 10).map((d) => ({
              label: f.t('decade', { decade: d.value }),
              value: d.songs,
            }))}
            format={songs}
            tickFormat={f.tick}
          />
        </Card>
        <Card
          title={f.t('lengths')}
          note={f.t('averageLength', { length: formatDuration2(average) })}
        >
          <ColumnChart
            title={f.t('lengths')}
            points={lengths.map((l) => ({
              label: f.t(l.value === 10 ? 'minutesOver' : 'minutesFrom', {
                from: l.value,
                to: l.value + 1,
              }),
              tick: l.value === 10 ? '10+' : String(l.value),
              value: l.songs,
            }))}
            format={songs}
            tickFormat={f.tick}
          />
        </Card>
      </div>
      <div className={classes.row}>
        <Card title={f.t('topGenres')} note={f.t('songs')}>
          <BarList
            rows={songRows(
              stats.topGenres,
              (g) =>
                `/song?filter=${encodeURIComponent(JSON.stringify({ genre_id: [g.id] }))}`,
            )}
          />
        </Card>
        <Card title={f.t('topArtists')} note={f.t('songs')}>
          <BarList
            rows={songRows(stats.topArtists, (g) => `/artist/${g.id}/show`)}
          />
        </Card>
      </div>
    </>
  )
}

const Stats = () => {
  const classes = useStyles()
  const f = useFormats()

  return (
    <div className={classes.root}>
      <h1 className={classes.title}>{f.t('name')}</h1>
      <Loaded path="/stats" f={f}>
        {(stats) => (
          <>
            <p className={classes.summary}>
              {stats.missingSongs > 0
                ? f.t('missing', { smart_count: stats.missingSongs })
                : f.t('description')}
            </p>
            {stats.songs === 0 ? (
              <p className={classes.message}>{f.t('empty')}</p>
            ) : (
              <>
                <Library stats={stats} f={f} />
                <h2 className={classes.section}>{f.t('listening')}</h2>
                <p className={classes.summary}>{f.t('listeningNote')}</p>
                <Listening
                  listening={stats.listening}
                  librarySongs={stats.songs}
                  f={f}
                />
              </>
            )}
          </>
        )}
      </Loaded>
    </div>
  )
}

export default Stats
