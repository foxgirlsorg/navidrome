import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslate } from 'react-admin'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { connectUi } from '../connect/reducer'
import { MinimizeIcon } from '../shell/icons'
import { Progress, Transport } from './Controls'

const useStyles = makeStyles((theme) => ({
  root: {
    position: 'fixed',
    inset: 0,
    zIndex: 1300,
    display: 'flex',
    flexDirection: 'column',
    padding: '48px 56px 24px',
    boxSizing: 'border-box',
    overflow: 'hidden',
    isolation: 'isolate',
    background: theme.palette.background.default,
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    '&::before': {
      content: '""',
      position: 'absolute',
      zIndex: -1,
      inset: -120,
      backgroundImage: 'var(--full-cover)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      filter: 'blur(90px)',
      opacity: 0.5,
    },
  },
  stage: {
    flex: 1,
    minHeight: 0,
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 6fr)',
    gap: 64,
    alignItems: 'center',
  },
  sleeve: { display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 },
  cover: {
    width: 'min(100%, 52vh)',
    aspectRatio: '1',
    borderRadius: 10,
    objectFit: 'cover',
  },
  title: { fontSize: 24, fontWeight: 700 },
  artist: { fontSize: 16, color: theme.palette.text.secondary },
  lyrics: { height: '100%', minHeight: 0 },
  controls: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  exit: { position: 'absolute', right: 0, top: 0 },
}))

// The cover's most vivid colour, light enough to carry a dark glyph.
const useCoverAccent = (src) => {
  const [accent, setAccent] = useState()
  useEffect(() => {
    setAccent(undefined)
    if (!src) return
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 16
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(img, 0, 0, 16, 16)
      const { data } = context.getImageData(0, 0, 16, 16)
      let best
      for (let i = 0; i < data.length; i += 4) {
        const rgb = [data[i], data[i + 1], data[i + 2]]
        const vivid = Math.max(...rgb) - Math.min(...rgb)
        if (!best || vivid > best.vivid) best = { rgb, vivid }
      }
      // A grey cover keeps the layout's accent.
      if (best.vivid < 40) return
      const lift = Math.max(1, 180 / Math.max(...best.rgb))
      const mix = best.rgb.map((c) => Math.round(c * lift * 0.8 + 40))
      setAccent(`rgb(${mix.map((c) => Math.min(255, c)).join(',')})`)
    }
    img.src = src
  }, [src])
  return accent
}

const FullScreen = ({ cover, title, artist, lyrics, progress, transport }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const close = () => dispatch(connectUi({ fullscreen: false }))
  const accent = useCoverAccent(cover)
  useEffect(() => {
    const onKey = (e) =>
      e.key === 'Escape' && dispatch(connectUi({ fullscreen: false }))
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch])

  return (
    <div
      className={classes.root}
      role="dialog"
      aria-label={title}
      style={{
        '--full-cover': cover && `url("${cover}")`,
        '--full-accent': accent,
      }}
    >
      <div className={classes.stage}>
        <div className={classes.sleeve}>
          {cover && <img className={classes.cover} src={cover} alt="" />}
          <div>
            <div className={classes.title}>{title}</div>
            <div className={classes.artist}>{artist}</div>
          </div>
        </div>
        <div className={classes.lyrics}>{lyrics}</div>
      </div>
      <div className={classes.controls}>
        <Transport
          {...transport}
          onShuffle={undefined}
          onRepeat={undefined}
          large
        />
        <IconButton
          className={classes.exit}
          aria-label={translate('connect.exitFullscreen')}
          onClick={close}
        >
          <MinimizeIcon fontSize="small" />
        </IconButton>
        <Progress {...progress} stacked />
      </div>
    </div>
  )
}

export default FullScreen
