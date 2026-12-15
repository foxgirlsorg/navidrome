import { spotifyTokens as t } from '../themes/spotifyLayout'

// Global rules for the Spotify-style layout: transitions, covers, player bar.
// Motion is limited to transform and opacity and is switched off for reduced-motion users.
const spotifyStyles = (accent) => ({
  '@global': {
    body: { backgroundColor: t.ground },
    '*': { scrollbarWidth: 'thin', scrollbarColor: `${t.hover} transparent` },
    '::-webkit-scrollbar': { width: 10, height: 10 },
    '::-webkit-scrollbar-thumb': {
      backgroundColor: t.hover,
      borderRadius: 8,
    },
    ':focus-visible': { outline: `2px solid ${accent}`, outlineOffset: 2 },

    // Album/artist grid tiles lift on hover; the play control rises into view.
    '.MuiGridListTile-root': { padding: '8px !important' },
    '.MuiGridListTile-tile': {
      borderRadius: 10,
      padding: '12px 12px 16px',
      backgroundColor: t.raised,
      overflow: 'visible',
      transition:
        'transform 220ms cubic-bezier(.2,.7,.2,1), background-color 180ms',
      '&:hover': { transform: 'translateY(-4px)', backgroundColor: t.hover },
    },
    '.MuiGridListTile-tile img, .MuiGridListTile-tile [class*="cover"]': {
      borderRadius: 6,
    },
    '.MuiGridListTileBar-root': {
      background: 'none !important',
      backgroundColor: 'transparent !important',
      position: 'absolute',
      inset: 0,
      height: 'auto !important',
    },
    '.MuiGridListTileBar-titleWrap': {
      position: 'absolute',
      right: 10,
      bottom: 10,
      margin: 0,
      flexGrow: 0,
      transform: 'translateY(10px)',
      transition: 'transform 220ms cubic-bezier(.2,.7,.2,1)',
    },
    '.MuiGridListTile-tile:hover .MuiGridListTileBar-titleWrap, .MuiGridListTile-tile:focus-within .MuiGridListTileBar-titleWrap':
      { transform: 'none' },
    '.MuiGridListTileBar-title': { display: 'none' },
    '.MuiGridListTileBar-subtitle': { overflow: 'visible', lineHeight: 0 },
    '.MuiGridListTileBar-titleWrap button[aria-label="play"]': {
      width: 44,
      height: 44,
      backgroundColor: accent,
      color: '#000',
      transition: 'transform 160ms cubic-bezier(.2,.7,.2,1), filter 160ms',
      '&:hover': { backgroundColor: accent, transform: 'scale(1.07)' },
      '&:active': { transform: 'scale(0.97)' },
      '& svg': { fontSize: 26 },
    },
    '.MuiGridListTileBar-actionIcon': {
      position: 'absolute',
      top: 8,
      right: 8,
      margin: 0,
      borderRadius: 999,
      backgroundColor: 'rgba(10,10,11,0.62)',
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

    // The first action of an album/playlist page becomes the big round play button.
    'main .MuiToolbar-root > div > div:first-child > .MuiButton-root:first-child':
      {
        width: 56,
        height: 56,
        minWidth: 56,
        marginRight: 16,
        borderRadius: '50%',
        backgroundColor: accent,
        color: '#000',
        fontSize: 0,
        transition: 'transform 160ms cubic-bezier(.2,.7,.2,1)',
        '&:hover': { backgroundColor: accent, transform: 'scale(1.06)' },
        '&:active': { transform: 'scale(0.96)' },
        '& svg': { fontSize: 32, margin: 0 },
        '& .MuiButton-startIcon': { margin: 0 },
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
        backgroundColor: `${t.raised} !important`,
        boxShadow: 'none !important',
        borderTop: `1px solid ${t.hover}`,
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
        height: 80,
        padding: '0 12px',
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
        top: 12,
        transform: 'translateX(-50%)',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        margin: 0,
        '& .prev-audio svg, & .next-audio svg': {
          width: '18px !important',
          height: '18px !important',
        },
        '& .play-btn svg': {
          width: '30px !important',
          height: '30px !important',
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
      '& .music-player-panel .audio-main .rc-slider-track': {
        backgroundColor: '#fff !important',
      },
      '& .music-player-panel .audio-main .rc-slider-handle': {
        opacity: 0,
        transition: 'opacity 120ms',
      },
      '& .music-player-panel .audio-main:hover': {
        '& .rc-slider-track': { backgroundColor: `${accent} !important` },
        '& .rc-slider-handle': {
          opacity: 1,
          backgroundColor: '#fff !important',
          borderColor: '#fff !important',
        },
      },
      '& .music-player-panel .sound-operation': { width: '64px !important' },
      '@media (max-width:1100px)': {
        '& .music-player-panel .lyric-btn': { display: 'none' },
      },
      '& .rc-slider-rail': { backgroundColor: `${t.hover} !important` },
      '& svg:hover, & svg:active': { color: `${accent} !important` },
      '& .audio-item.playing svg, & .audio-item.playing .player-singer': {
        color: `${accent} !important`,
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
