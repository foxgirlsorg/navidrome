import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from 'react-admin'
import clsx from 'clsx'
import { makeStyles } from '@material-ui/core/styles'
import { httpClient } from '../dataProvider'
import subsonic from '../subsonic'
import { activeLine, parseLyrics } from './lines'

const useStyles = makeStyles((theme) => ({
  root: {
    height: '100%',
    overflowY: 'auto',
    scrollbarWidth: 'none',
    padding: '40px 0',
    boxSizing: 'border-box',
    maskImage:
      'linear-gradient(transparent, #000 12%, #000 80%, transparent 100%)',
  },
  line: {
    display: 'block',
    width: '100%',
    border: 0,
    background: 'none',
    textAlign: 'left',
    font: 'inherit',
    fontWeight: 700,
    fontSize: 22,
    lineHeight: 1.3,
    padding: '10px 0',
    color: theme.palette.text.primary,
    opacity: 0.35,
    filter: 'blur(1.5px)',
    cursor: 'pointer',
    transition: 'opacity 200ms, filter 200ms',
    '&:hover, &:focus-visible': { opacity: 0.8, filter: 'none' },
  },
  large: { fontSize: 30, padding: '12px 0' },
  active: { opacity: '1 !important', filter: 'none' },
  plain: { opacity: 0.85, filter: 'none', cursor: 'default' },
  empty: { color: theme.palette.text.secondary, padding: '24px 0' },
}))

// Asked of the server, which also reads .lrc files and lyrics plugins.
const useLyrics = (songId) => {
  const [all, setAll] = useState()
  useEffect(() => {
    setAll(undefined)
    if (!songId) return
    let gone = false
    httpClient(subsonic.url('getLyricsBySongId', songId))
      .then(({ json }) => {
        const list = json['subsonic-response'].lyricsList
        if (!gone) setAll(list?.structuredLyrics || [])
      })
      .catch(() => !gone && setAll([]))
    return () => {
      gone = true
    }
  }, [songId])
  return all
}

const Lyrics = ({ songId, position, onSeek, large }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const all = useLyrics(songId)
  const lyrics = useMemo(() => parseLyrics(all), [all])
  const at = lyrics?.synced
    ? activeLine(lyrics.lines, position * 1000)
    : undefined
  const current = useRef(null)
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [at, lyrics])

  if (!lyrics) {
    if (songId && !all) return null
    return <div className={classes.empty}>{translate('connect.noLyrics')}</div>
  }
  return (
    <div className={classes.root}>
      {lyrics.lines.map((line, i) => (
        <button
          type="button"
          key={i}
          ref={i === Math.max(at, 0) ? current : null}
          aria-current={i === at || undefined}
          className={clsx(
            classes.line,
            large && classes.large,
            i === at && classes.active,
            !lyrics.synced && classes.plain,
          )}
          onClick={() => lyrics.synced && onSeek?.(line.start / 1000)}
        >
          {line.text}
        </button>
      ))}
    </div>
  )
}

export default Lyrics
