import { shellTokens as t } from '../themes/spotifyLayout'
import hanken from '../shell/fonts/HankenGrotesk-latin.woff2'

// Global rules for the new layout: transitions, covers, player bar.
// Motion is limited to transform and opacity and is switched off for reduced-motion users.
const spotifyStyles = (accent) => ({
  '@global': {
    '@font-face': {
      fontFamily: 'Hanken Grotesk',
      fontWeight: '400 700',
      fontDisplay: 'swap',
      src: `url(${hanken}) format('woff2')`,
    },
    body: { backgroundColor: t.ground },
    '*': { scrollbarWidth: 'thin', scrollbarColor: `${t.raised} transparent` },
    '::-webkit-scrollbar': { width: 10, height: 10 },
    '::-webkit-scrollbar-thumb': {
      backgroundColor: t.raised,
      borderRadius: 8,
    },
    ':focus-visible': { outline: `2px solid ${accent}`, outlineOffset: 2 },

    // Album/artist grid: bare covers, the play control appears on hover.
    '.MuiGridListTile-root': { padding: '7px !important' },
    '.MuiGridListTile-tile': { overflow: 'visible' },
    '.MuiGridListTile-tile img, .MuiGridListTile-tile [class*="cover"]': {
      borderRadius: 4,
    },
    '.MuiGridListTileBar-root': {
      background: 'none !important',
      position: 'absolute',
      inset: 0,
      height: 'auto !important',
    },
    '.MuiGridListTileBar-titleWrap': {
      position: 'absolute',
      right: 8,
      bottom: 8,
      margin: 0,
      flexGrow: 0,
    },
    '.MuiGridListTileBar-title': { display: 'none' },
    '.MuiGridListTileBar-subtitle': { overflow: 'visible', lineHeight: 0 },
    '.MuiGridListTileBar-titleWrap button[aria-label="play"]': {
      width: 40,
      height: 40,
      backgroundColor: accent,
      color: t.ink,
      '&:hover': { backgroundColor: accent },
      '&:active': { transform: 'scale(0.84)' },
      '& svg': { fontSize: 24 },
    },
    '.MuiGridListTileBar-actionIcon': {
      position: 'absolute',
      top: 8,
      right: 8,
      margin: 0,
      borderRadius: 999,
      backgroundColor: 'rgba(14,13,12,0.62)',
    },

    // Table headers sit on the page, with no band of their own.
    'main .MuiTableHead-root .MuiTableCell-head': {
      backgroundColor: 'transparent !important',
      border: 'none !important',
      borderRadius: 0,
    },

    'main .MuiTableCell-body.column-title': {
      color: t.text,
      fontWeight: 500,
    },

    // Table links stay in the text colour; the accent is kept for actions and progress.
    '.MuiTableCell-root a': {
      color: 'inherit',
      '&:hover': { textDecoration: 'underline' },
    },

    // Remaining page actions shrink to icons (labels become tooltips, see useActionTitles).
    'main .MuiToolbar-root > div > div:first-child > .MuiButton-root': {
      minWidth: 40,
      height: 40,
      padding: 8,
      fontSize: 0,
      borderRadius: '50%',
      color: t.muted,
      '&:hover': { color: t.text, backgroundColor: 'transparent' },
      '& svg': { fontSize: 24, margin: 0 },
      '& .MuiButton-startIcon': { margin: 0 },
    },
    'main .MuiToolbar-root': { paddingLeft: 13, paddingRight: 16 },
    '@media (max-width:959.95px)': {
      'main .MuiToolbar-root': { paddingLeft: 0, paddingRight: 8 },
    },
    'main .MuiToolbar-root > div': { flexWrap: 'wrap', gap: 4 },

    // Album/playlist pages: the first two actions are the Play and Shuffle pills.
    'main[data-detail] .MuiToolbar-root > div > div:first-child > .MuiButton-root:nth-child(-n+2), main[data-detail] .MuiToolbar-root > .MuiButton-root:nth-child(-n+2)':
      {
        height: 36,
        minWidth: 116,
        padding: '7px 20px',
        marginRight: 8,
        borderRadius: 18,
        backgroundColor: t.raised,
        color: t.text,
        fontSize: 14,
        fontWeight: 500,
        textTransform: 'none',
        '&:hover': { backgroundColor: t.input, color: t.text },
        '&:active': { transform: 'scale(0.97)' },
        '& svg': { fontSize: 18 },
        '& .MuiButton-startIcon': { marginRight: 8 },
      },
    'main[data-detail] .MuiToolbar-root > div > div:first-child > .MuiButton-root:first-child, main[data-detail] .MuiToolbar-root > .MuiButton-root:first-child':
      {
        backgroundColor: accent,
        color: t.ink,
        '&:hover': {
          backgroundColor: accent,
          color: t.ink,
          filter: 'brightness(1.08)',
        },
      },

    // The player bar slides in from below.
    '@keyframes ndSlideUp': {
      from: { transform: 'translateY(100%)' },
      to: { transform: 'none' },
    },
    '.react-jinke-music-player-main': {
      '& .music-player': {
        animation: 'ndSlideUp 320ms cubic-bezier(.2,.7,.2,1)',
      },
      '& .music-player-panel': {
        backgroundColor: `${t.card} !important`,
        boxShadow: 'none !important',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: -60,
          backgroundImage: 'var(--now-cover)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(48px)',
          opacity: 0.225,
          pointerEvents: 'none',
        },
      },
      '& .rc-slider-track, & .rc-slider-handle': {
        backgroundColor: `${accent} !important`,
        borderColor: `${accent} !important`,
      },
      // Spotify's bar: cover and title left, transport + progress centred on the screen, tools right.
      '& .music-player-panel .panel-content': {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        height: 84,
        padding: '0 16px',
        gap: 12,
      },
      '& .music-player-panel .img-content': {
        flex: '0 0 auto',
        width: '56px !important',
        height: '56px !important',
        borderRadius: '4px !important',
        animation: 'none !important',
        margin: '0 !important',
      },
      '& .music-player-panel .progress-bar-content': { display: 'contents' },
      '& .music-player-panel .audio-title': {
        flex: '0 1 auto',
        maxWidth: '26%',
        display: 'block',
        width: 'auto !important',
        minWidth: 0,
        margin: '0 !important',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        fontSize: 14,
        lineHeight: 1.4,
        '&, & a, & span': { color: `${t.text} !important` },
        '& a span:last-child': { color: `${t.muted} !important`, fontSize: 12 },
      },
      '& .music-player-panel .player-content': {
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        marginLeft: 'auto',
        '& > li.item': { listStyle: 'none', display: 'flex' },
        '& > li.item .MuiIconButton-root': { padding: 4 },
        '& > li.item svg, & .play-sounds svg, & .loop-btn svg, & .lyric-btn svg, & .audio-lists-btn svg':
          {
            width: '16px !important',
            height: '16px !important',
            fontSize: '16px !important',
          },
        '& .audio-lists-num': { fontSize: 11 },
        '& .play-sounds, & .loop-btn, & .lyric-btn, & .audio-lists-btn': {
          margin: '0 !important',
          padding: '0 6px',
        },
      },
      '& .music-player-panel .destroy-btn': { display: 'none !important' },
      // Transport controls and progress, centred on the whole bar.
      '& .music-player-panel .player-content > span.group:first-child': {
        position: 'absolute',
        left: '50%',
        top: 8,
        transform: 'translateX(-50%)',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        margin: 0,
        '& .prev-audio svg, & .next-audio svg': {
          width: '18px !important',
          height: '18px !important',
        },
        '& .play-btn': {
          width: 38,
          height: 38,
          borderRadius: '50%',
          backgroundColor: t.text,
          color: t.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
        },
        '& .play-btn svg': {
          width: '24px !important',
          height: '24px !important',
          color: `${t.ink} !important`,
        },
      },
      '& .music-player-panel .audio-main': {
        position: 'absolute',
        left: '50%',
        bottom: 10,
        transform: 'translateX(-50%)',
        width: 'min(520px, 38vw) !important',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        margin: '0 !important',
      },
      '& .music-player-panel .audio-main .progress-bar': { flex: 1 },
      '& .music-player-panel .current-time, & .music-player-panel .duration': {
        fontSize: 11,
        color: `${t.muted} !important`,
        width: 'auto !important',
        minWidth: 32,
      },
      '& .music-player-panel .audio-main .rc-slider-handle': {
        opacity: 0,
        transition: 'opacity 120ms',
      },
      '& .music-player-panel .audio-main:hover': {
        '& .rc-slider-handle': {
          opacity: 1,
          backgroundColor: `${t.text} !important`,
          borderColor: `${t.text} !important`,
        },
      },
      '& .music-player-panel .sound-operation': { width: '64px !important' },
      '@media (max-width:1100px)': {
        '& .music-player-panel .lyric-btn': { display: 'none' },
      },
      '& .rc-slider-rail': { backgroundColor: `${t.input} !important` },
      '& svg:hover, & svg:active': { color: `${accent} !important` },
      '& .audio-item.playing svg, & .audio-item.playing .player-name, & .audio-item.playing .player-singer':
        {
          color: `${accent} !important`,
        },
    },
    // Full-screen player on phones: a solid ground and a square cover.
    '.react-jinke-music-player-mobile': {
      backgroundColor: `${t.ground} !important`,
    },
    '.react-jinke-music-player-mobile-cover': {
      border: 'none !important',
      borderRadius: '4px !important',
      boxShadow: 'none !important',
      '& img.cover': { animation: 'none !important' },
    },

    // The queue docks to the right, above the player bar.
    '@media (min-width: 960px)': {
      '.react-jinke-music-player-main .audio-lists-panel': {
        top: 0,
        right: 0,
        bottom: 84,
        width: 340,
        height: 'auto',
        borderRadius: 0,
        backgroundColor: `${t.card} !important`,
        boxShadow: 'none',
      },
      '.react-jinke-music-player-main .audio-lists-panel-content': {
        height: 'calc(100% - 50px)',
      },
    },
    '@media (prefers-reduced-motion: reduce)': {
      '*, *::before, *::after': {
        animation: 'none !important',
        transition: 'none !important',
      },
    },
  },
})

export default spotifyStyles
