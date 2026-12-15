import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'
import { useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { SharePlayerView } from '../share/SharePlayer'
import VolumeControl from '../share/VolumeControl'

// Frame sizes the share page is previewed at; the frame is scaled to fit the column
const FRAME_SIZE = {
  desktop: { width: 1024, height: 820 },
  mobile: { width: 390, height: 780 },
}

const SAMPLE_COVER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#333"/><g fill="#555"><rect width="2" height="2"/><rect x="4" width="2" height="2"/><rect x="2" y="2" width="2" height="2"/><rect x="6" y="2" width="2" height="2"/><rect y="4" width="2" height="2"/><rect x="4" y="4" width="2" height="2"/><rect x="2" y="6" width="2" height="2"/><rect x="6" y="6" width="2" height="2"/></g></svg>',
  )

const SAMPLE_TRACKS = [
  {
    name: 'Sample Track',
    singer: 'Sample Artist',
    musicSrc: '',
    cover: SAMPLE_COVER,
    duration: 215,
  },
]

const noop = () => {}

// No audio, no stream: the preview only needs the player's markup and styles
const PREVIEW_OPTIONS = {
  mode: 'full',
  toggleMode: false,
  mobileMediaQuery: '',
  showDownload: false,
  showReload: false,
  showMediaSession: false,
  theme: 'auto',
  showThemeSwitch: false,
  restartCurrentOnPrev: true,
  remove: false,
  spaceBar: false,
  defaultVolume: 0.5,
  volumeFade: { fadeIn: 200, fadeOut: 200 },
  sortableOptions: { delay: 200, delayOnTouchOnly: true },
  extendsContent: (
    <VolumeControl
      initialVolume={0.5}
      onVolumeChange={noop}
      onMutedChange={noop}
    />
  ),
}

const STYLE_ID = 'share-preview-style'

// The admin's own stylesheets, so the preview matches the real page. Read via
// CSSOM so JSS rules that are updated in place are picked up.
const appStyles = () =>
  Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
      } catch (e) {
        // Cross-origin sheets cannot be read
        return ''
      }
    })
    .join('\n')

const useStyles = makeStyles((theme) => ({
  box: { width: '100%' },
  scaler: {
    overflow: 'hidden',
    margin: '0 auto',
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.shape.borderRadius,
  },
  frame: {
    display: 'block',
    border: 0,
    transformOrigin: 'top left',
  },
}))

// Renders the share page inside an iframe so the custom CSS cannot restyle
// the admin page, and the desktop/mobile widths get real media queries.
const SharePreview = ({ style, bgImage, logoUrl, customCss, device }) => {
  const translate = useTranslate()
  const classes = useStyles()
  const boxRef = useRef(null)
  const frameRef = useRef(null)
  const [doc, setDoc] = useState(null)
  const [scale, setScale] = useState(1)
  const { width, height } = FRAME_SIZE[device]

  useEffect(() => {
    const frameDoc = frameRef.current && frameRef.current.contentDocument
    if (frameDoc) {
      setDoc(frameDoc)
    }
  }, [])

  useEffect(() => {
    const measure = () => {
      const box = boxRef.current
      setScale(
        box && box.clientWidth ? Math.min(1, box.clientWidth / width) : 1,
      )
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [width])

  // Runs after the portal's children have rendered, so the JSS rules for the
  // current style values are already in the admin document
  useLayoutEffect(() => {
    if (!doc) return
    let styleEl = doc.getElementById(STYLE_ID)
    if (!styleEl) {
      styleEl = doc.createElement('style')
      styleEl.id = STYLE_ID
      doc.head.appendChild(styleEl)
    }
    styleEl.textContent = appStyles() + '\n' + customCss
    // The player portals to the frame's body, so the accent goes on the frame root like the real page
    doc.documentElement.style.setProperty('--share-accent', style.accent)
  })

  return (
    <div ref={boxRef} className={classes.box}>
      <div
        className={classes.scaler}
        style={{ width: width * scale, height: height * scale }}
      >
        <iframe
          ref={frameRef}
          title={translate('siteconfig.sharePage.preview', { _: 'Preview' })}
          className={classes.frame}
          style={{
            width,
            height,
            transform: `scale(${scale})`,
          }}
        />
      </div>
      {doc &&
        createPortal(
          <SharePlayerView
            style={style}
            bgImage={bgImage}
            logoUrl={logoUrl}
            tracks={SAMPLE_TRACKS}
            options={{ ...PREVIEW_OPTIONS, getContainer: () => doc.body }}
            single
          />,
          doc.body,
        )}
    </div>
  )
}

SharePreview.propTypes = {
  style: PropTypes.shape({
    accent: PropTypes.string,
    background: PropTypes.string,
    heading: PropTypes.string,
    footer: PropTypes.string,
    hideCover: PropTypes.bool,
  }).isRequired,
  bgImage: PropTypes.string,
  logoUrl: PropTypes.string,
  customCss: PropTypes.string,
  device: PropTypes.oneOf(['desktop', 'mobile']).isRequired,
}

SharePreview.defaultProps = {
  bgImage: '',
  logoUrl: '',
  customCss: '',
}

export default SharePreview
