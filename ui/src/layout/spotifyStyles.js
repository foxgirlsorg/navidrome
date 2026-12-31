import { accentInk, shellTokens as t } from '../themes/spotifyLayout'
import hanken from '../shell/fonts/HankenGrotesk-latin.woff2'

// Global rules for the new layout: transitions, covers, page actions.
// Motion is limited to transform and opacity and is switched off for reduced-motion users.
const spotifyStyles = (accent) => ({
  '@global': {
    '@font-face': {
      fontFamily: 'Hanken Grotesk',
      fontWeight: '400 700',
      fontDisplay: 'swap',
      src: `url(${hanken}) format('woff2')`,
    },
    body: { backgroundColor: `${t.ground} !important` },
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
      color: accentInk(accent),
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
      fontWeight: 600,
    },
    // The song that is playing, and a play glyph in place of the number on hover.
    'main tr.nd-current .column-title': { color: `${accent} !important` },
    '@media (hover: hover)': {
      'main tr:hover .column-trackNumber': {
        position: 'relative',
        '& > *': { visibility: 'hidden' },
        '&::after': {
          content: '""',
          position: 'absolute',
          top: 'calc(50% - 6px)',
          left: 14,
          width: 10,
          height: 12,
          backgroundColor: t.text,
          clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
        },
      },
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
    'main .MuiToolbar-root': { paddingLeft: 24, paddingRight: 24 },
    '@media (max-width:959.95px)': {
      'main .MuiToolbar-root': { paddingLeft: 16, paddingRight: 8 },
    },
    'main .MuiToolbar-root:not([data-test])': { alignItems: 'center' },
    'main .MuiToolbar-root > div': { flexWrap: 'wrap', gap: 4 },

    // Album, playlist and artist pages: a round Play button, then Shuffle, larger than the rest.
    'main[data-detail] .MuiToolbar-root:not([data-test]) .MuiButton-root': {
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
    'main[data-detail] .MuiToolbar-root:not([data-test]) > div > div:first-child > .MuiButton-root:first-child, main[data-detail] .MuiToolbar-root:not([data-test]) > .MuiButton-root:first-child':
      {
        width: 56,
        height: 56,
        marginRight: 12,
        backgroundColor: accent,
        color: accentInk(accent),
        '&:hover': { backgroundColor: accent, color: accentInk(accent) },
        '&:active': { transform: 'scale(0.96)' },
        '& svg': { fontSize: 32 },
      },
    'main[data-detail] .MuiToolbar-root:not([data-test]) > div > div:first-child > .MuiButton-root:nth-child(2) svg, main[data-detail] .MuiToolbar-root:not([data-test]) > .MuiButton-root:nth-child(2) svg':
      { fontSize: 28 },
    'main[data-detail] .MuiToolbar-root:not([data-test]) > div > div:first-child':
      {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
      },
    'main[data-detail] .MuiToolbar-root:not([data-test])': {
      paddingTop: 16,
      paddingBottom: 8,
      alignItems: 'center',
    },
    // List pages nest one toolbar in another.
    'main .MuiToolbar-root .MuiToolbar-root': {
      padding: '0 !important',
      minHeight: 0,
    },
    // Phones get icon buttons from react-admin instead, on a band of their own.
    '@media (max-width:599.95px)': {
      'main .MuiToolbar-root:not([data-test])': {
        backgroundColor: 'transparent !important',
      },
      'main .MuiToolbar-root .MuiIconButton-colorPrimary': {
        padding: 9,
        color: t.muted,
      },
      'main[data-detail] .MuiToolbar-root:not([data-test]) > div > div:first-child > .MuiIconButton-root:first-child, main[data-detail] .MuiToolbar-root:not([data-test]) > .MuiIconButton-root:first-child':
        {
          width: 52,
          height: 52,
          marginRight: 6,
          padding: 0,
          backgroundColor: accent,
          color: accentInk(accent),
          '& svg': { fontSize: 30 },
        },
    },
    'main .MuiCard-root > .MuiTable-root, main .MuiPaper-root > .MuiTable-root':
      { backgroundColor: 'transparent' },

    '@media (prefers-reduced-motion: reduce)': {
      '*, *::before, *::after': {
        animation: 'none !important',
        transition: 'none !important',
      },
    },
  },
})

export default spotifyStyles
