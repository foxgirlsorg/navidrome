import { inkOn } from '../shell/coverColor'

// The new layout's theme: warm near-black surfaces, one accent for actions and progress.
// spotifyTokens is what the sign-in page still uses.
const tokens = {
  ground: '#000000',
  panel: '#121212',
  raised: '#181818',
  hover: '#282828',
  text: '#f4f4f5',
  muted: '#b3b3b3',
}

export const spotifyTokens = tokens

export const shellTokens = {
  ground: '#0e0d0c',
  card: '#181614',
  raised: '#262320',
  hover: '#322e2a',
  border: '#282522',
  input: '#48433d',
  text: '#f6f3ee',
  muted: '#aca69c',
  ink: '#141210',
}

// The accent is the admin's or the user's choice, so what sits on it cannot assume a light one.
export const accentInk = (accent) =>
  inkOn([1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16)))

const font =
  '"Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

const phone = '@media (max-width:599.95px)'

// Album, playlist and artist pages open on a flat field of the cover's colour, set by the shell.
const headTitle = {
  fontSize: 'clamp(28px, 4.2vw, 60px)',
  fontWeight: 700,
  lineHeight: 1.08,
  letterSpacing: '-0.03em',
  margin: '0 0 8px',
}
const headCover = { objectFit: 'cover', borderRadius: 8, boxShadow: 'none' }
const pageHead = {
  root: {
    boxShadow: 'none',
    borderRadius: 0,
    minWidth: 0,
    // Runs up behind the top bar.
    marginTop: -64,
    '@media (min-width:600px)': { padding: '88px 24px 28px', minWidth: 0 },
    backgroundColor: 'var(--page)',
    color: 'var(--page-ink)',
    transition: 'background-color 240ms',
    '& .MuiTypography-root, & a, & .MuiIconButton-root, & .MuiChip-root': {
      color: 'inherit',
    },
    '& .MuiChip-root': { backgroundColor: 'transparent', height: 24 },
    '& .MuiChip-label': { padding: '0 10px 0 0', fontWeight: 600 },
    '& .MuiRating-root': { color: 'inherit' },
    '& .MuiRating-iconEmpty': { color: 'inherit', opacity: 0.45 },
    [phone]: { padding: '64px 16px 20px', minWidth: 0 },
    '@media (max-width:959.95px)': { marginTop: -56 },
  },
  cardContents: {
    alignItems: 'flex-end',
    gap: 28,
    [phone]: { flexDirection: 'column', alignItems: 'flex-start', gap: 16 },
  },
  coverParent: {
    '@media (min-width:600px)': { height: 224, width: 224, minWidth: 224 },
    '@media (min-width:1280px)': { height: 224, width: 224, minWidth: 224 },
    [phone]: { height: 188, width: 188, minWidth: 188, alignSelf: 'center' },
  },
  details: { minWidth: 0 },
  content: { padding: '0 !important', flex: 'none' },
  recordName: headTitle,
  recordArtist: { fontSize: 15, fontWeight: 600 },
  recordMeta: { fontSize: 15 },
  notes: { float: 'none', maxWidth: '75ch' },
}

const spotifyTheme = (accent) => ({
  themeName: 'Spotify',
  palette: {
    type: 'dark',
    primary: { main: accent, contrastText: accentInk(accent) },
    secondary: { main: accent },
    // Pages sit on a panel; menus, dialogs and cards are one step lighter.
    background: { default: shellTokens.card, paper: shellTokens.raised },
    text: { primary: shellTokens.text, secondary: shellTokens.muted },
    divider: shellTokens.border,
    action: { hover: shellTokens.raised, selected: shellTokens.hover },
  },
  shape: { borderRadius: 8 },
  typography: {
    button: { textTransform: 'none' },
    fontFamily: font,
    h5: { fontWeight: 600, letterSpacing: '-0.015em' },
    h6: { fontWeight: 600, letterSpacing: '-0.01em' },
  },
  overrides: {
    MuiPaper: {
      root: { backgroundImage: 'none' },
      elevation1: { boxShadow: 'none' },
    },
    MuiAppBar: {
      colorSecondary: {
        backgroundColor: shellTokens.ground,
        color: shellTokens.text,
        boxShadow: 'none',
      },
      colorPrimary: {
        backgroundColor: shellTokens.ground,
        color: shellTokens.text,
        boxShadow: 'none',
      },
    },
    MuiButton: {
      containedPrimary: {
        color: accentInk(accent),
        fontWeight: 500,
        borderRadius: 999,
        boxShadow: 'none',
        transition:
          'transform 160ms cubic-bezier(.2,.7,.2,1), background-color 160ms',
        '&:hover': { boxShadow: 'none' },
        '&:active': { transform: 'scale(0.98)' },
      },
      textPrimary: { color: shellTokens.text },
    },
    MuiTableRow: {
      root: {
        transition: 'background-color 120ms',
        '&:hover': { backgroundColor: shellTokens.raised },
      },
      head: { '&:hover': { backgroundColor: 'transparent' } },
    },
    MuiTableCell: {
      root: {
        borderBottomColor: 'transparent',
        boxSizing: 'border-box',
        padding: '4px 12px',
        height: 48,
        '&:first-child': { borderRadius: '8px 0 0 8px' },
        '&:last-child': { borderRadius: '0 8px 8px 0' },
      },
      sizeSmall: { padding: '4px 12px' },
      body: { fontSize: 14, color: shellTokens.muted },
      head: {
        color: shellTokens.muted,
        fontWeight: 400,
        fontSize: 13,
        backgroundColor: 'transparent',
      },
    },
    MuiCard: { root: { backgroundColor: 'transparent' } },
    NDAlbumDetails: { ...pageHead, cover: headCover },
    NDPlaylistDetails: {
      ...pageHead,
      cover: headCover,
      title: headTitle,
      stats: { margin: 0, fontSize: 15 },
    },
    NDDesktopArtistDetails: {
      root: { ...pageHead.root, display: 'block' },
      artistDetail: {
        padding: 0,
        minHeight: 0,
        gap: 28,
        alignItems: 'flex-end',
        overflow: 'visible',
        color: 'inherit',
      },
      artistImage: {
        width: 208,
        minWidth: 208,
        height: 208,
        minHeight: 208,
        maxHeight: 208,
        borderRadius: '50%',
      },
      cover: { width: 208, height: 208, borderRadius: '50%' },
      content: { padding: '0 !important' },
      artistName: headTitle,
      details: { justifyContent: 'flex-end', minWidth: 0 },
      biography: {
        float: 'none',
        minHeight: 0,
        maxWidth: '75ch',
        // Without one it still keeps room for three lines.
        '&:has(p:empty), &:has(p > span:empty), &:has(p > span > span:empty)': {
          display: 'none',
        },
      },
      button: { marginLeft: 0, marginTop: 8 },
    },
    NDArtistShow: {
      actions: { padding: 0, justifyContent: 'flex-start !important' },
      actionsContainer: {
        padding: '16px 24px 8px',
        paddingLeft: 24,
        [phone]: { padding: '16px 16px 8px' },
      },
    },
    NDMobileArtistDetails: {
      root: { ...pageHead.root, background: 'var(--page) !important' },
      bgContainer: {
        height: 'auto',
        width: 'auto',
        gap: 16,
        alignItems: 'center',
        background: 'none',
        backdropFilter: 'none',
      },
      artistImage: { margin: 0, maxHeight: 'none', height: '7rem' },
      cover: { width: '7rem', borderRadius: '50%', boxShadow: 'none' },
      details: { margin: 0, minWidth: 0, flex: 1 },
      artistName: headTitle,
      biography: { margin: '16px 16px 0', '& p': { width: 'auto' } },
    },
    RaBulkActionsToolbar: {
      toolbar: { backgroundColor: shellTokens.hover, borderRadius: 8 },
      collapsed: { padding: '0 !important' },
    },
    MuiChip: { root: { backgroundColor: shellTokens.raised } },
    RaLayout: {
      root: { backgroundColor: shellTokens.ground },
      content: {
        backgroundColor: shellTokens.ground,
        borderRadius: 14,
        margin: '0 8px 8px 0',
        padding: 0,
        minWidth: 0,
        overflow: 'hidden',
      },
      contentWithSidebar: { padding: '0 0 0 8px' },
    },
    RaSidebar: {
      fixed: { backgroundColor: shellTokens.ground, borderRadius: 14 },
    },
    RaMenuItemLink: {
      root: {
        color: shellTokens.muted,
        borderRadius: 8,
        margin: '1px 8px',
        transition: 'color 140ms, background-color 140ms',
        '&:hover': {
          color: shellTokens.text,
          backgroundColor: shellTokens.raised,
        },
      },
      active: { color: shellTokens.text, backgroundColor: shellTokens.raised },
      icon: { color: 'inherit' },
    },
    NDLogin: {
      systemNameLink: { color: accent },
      card: { minWidth: 300, backgroundColor: shellTokens.ground },
      welcome: { color: shellTokens.text },
      button: { boxShadow: 'none' },
    },
  },
  player: { theme: 'dark', stylesheet: '' },
})

export default spotifyTheme
