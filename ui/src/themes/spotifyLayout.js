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
  hover: 'rgba(38,35,32,0.6)',
  border: '#282522',
  input: '#48433d',
  text: '#f6f3ee',
  muted: '#aca69c',
  ink: '#141210',
}

const font =
  '"Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

const spotifyTheme = (accent) => ({
  themeName: 'Spotify',
  palette: {
    type: 'dark',
    primary: { main: accent, contrastText: shellTokens.ink },
    secondary: { main: accent },
    background: { default: shellTokens.ground, paper: shellTokens.card },
    text: { primary: shellTokens.text, secondary: shellTokens.muted },
    divider: shellTokens.border,
    action: { hover: shellTokens.hover, selected: shellTokens.raised },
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
        color: shellTokens.ink,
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
        '&:hover': { backgroundColor: shellTokens.hover },
      },
      head: { '&:hover': { backgroundColor: 'transparent' } },
    },
    MuiTableCell: {
      root: {
        borderBottomColor: 'transparent',
        padding: '4px 12px',
        height: 40,
        '&:first-child': { borderRadius: '8px 0 0 8px' },
        '&:last-child': { borderRadius: '0 8px 8px 0' },
      },
      body: { fontSize: 14, color: shellTokens.muted },
      head: {
        color: shellTokens.muted,
        fontWeight: 400,
        fontSize: 13,
        backgroundColor: 'transparent',
      },
    },
    MuiCard: { root: { backgroundColor: 'transparent' } },
    NDAlbumDetails: {
      root: {
        boxShadow: 'none',
        padding: '24px 32px 8px',
        '@media (max-width:599.95px)': { padding: '16px' },
      },
      cardContents: { alignItems: 'center', gap: 20, flexWrap: 'wrap' },
      coverParent: {
        '@media (max-width:599.95px)': {
          height: 160,
          width: 160,
          minWidth: 160,
        },
        '@media (min-width:600px)': { height: 232, width: 232, minWidth: 232 },
        '@media (min-width:1280px)': { height: 232, width: 232, minWidth: 232 },
      },
      cover: {
        objectFit: 'cover',
        borderRadius: 4,
        boxShadow: 'none',
      },
      content: { paddingBottom: 0 },
      recordName: {
        fontSize: 28,
        fontWeight: 600,
        lineHeight: '34px',
        letterSpacing: '-0.02em',
        margin: 0,
      },
      recordArtist: {
        fontSize: 14,
        fontWeight: 500,
        color: shellTokens.muted,
        '& a': { color: 'inherit' },
      },
      recordMeta: { color: shellTokens.muted, fontSize: 13 },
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
