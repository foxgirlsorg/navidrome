import React, { useMemo } from 'react'
import { formatDuration2 } from '../utils'
import { BarList, ColumnChart, WeekHeatmap } from './charts'
import { Card, Figures } from './parts'
import { periodPoints, useStyles } from './shared'
import { playsOverTime, weekHours } from './statsData'

const MONDAY = new Date(2024, 0, 1)

// librarySongs is set for the user's own listening. Without it, the texts are about other people.
const Listening = ({ listening, librarySongs, f }) => {
  const classes = useStyles()
  const own = librarySongs !== undefined
  const text = (key) => f.t(own ? key : `server.${key}`)
  const { history } = listening
  const overTime = useMemo(() => playsOverTime(history), [history])
  const grid = useMemo(() => weekHours(history), [history])
  const plays = (n) => f.t('playCount', { smart_count: n })
  const days = grid.map((_, i) =>
    f.weekday(new Date(MONDAY.getFullYear(), 0, MONDAY.getDate() + i)),
  )

  if (listening.plays === 0) {
    return <p className={classes.message}>{text('noPlays')}</p>
  }
  return (
    <>
      <Figures
        className={classes.four}
        items={[
          [f.t('plays'), f.int(listening.plays)],
          [
            f.t('timeListened'),
            formatDuration2(Math.round(listening.duration / 60) * 60),
          ],
          own
            ? [
                f.t('songsPlayed'),
                f.percent(listening.songsPlayed / librarySongs),
              ]
            : [f.t('server.songsPlayed'), f.int(listening.songsPlayed)],
          [f.t('favourites'), f.int(listening.favourites)],
        ]}
      />
      {history.length > 0 ? (
        <div className={classes.row}>
          <Card title={f.t('plays')} note={f.t(`per.${overTime.unit}`)}>
            <ColumnChart
              title={f.t('plays')}
              points={periodPoints(overTime, 'plays', f)}
              format={plays}
              tickFormat={f.tick}
            />
          </Card>
          <Card title={text('hours')} note={text('hoursNote')}>
            <WeekHeatmap
              title={text('hours')}
              grid={grid}
              days={days}
              format={plays}
            />
          </Card>
        </div>
      ) : (
        <p className={classes.message}>
          {f.t(listening.historyEnabled ? 'noHistory' : 'historyDisabled')}
        </p>
      )}
      <div className={classes.row}>
        <Card title={text('mostPlayedArtists')} note={f.t('plays')}>
          <BarList
            rows={listening.topArtists.map((a) => ({
              key: a.id,
              name: a.name,
              value: a.plays,
              text: f.int(a.plays),
              to: `/artist/${a.id}/show`,
            }))}
          />
        </Card>
        <Card title={text('mostPlayedSongs')} note={f.t('plays')}>
          <BarList
            rows={listening.topSongs.map((s) => ({
              key: s.id,
              name: s.name,
              note: s.artist,
              value: s.plays,
              text: f.int(s.plays),
              to: `/album/${s.albumId}/show`,
            }))}
          />
        </Card>
      </div>
    </>
  )
}

export default Listening
