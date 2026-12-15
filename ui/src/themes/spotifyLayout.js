// Spotify-style theme: flat tone-stepped panels, one accent used only on actions and progress.
const tokens = {
  ground: '#000000',
  panel: '#121212',
  raised: '#181818',
  hover: '#282828',
  text: '#f4f4f5',
  muted: '#b3b3b3',
}

export const spotifyTokens = tokens

const font =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

const spotifyTheme = (accent) => ({
  themeName: 'Spotify',
  palette: {
    type: 'dark',
    primary: { main: accent },
    secondary: { main: accent },
    background: { default: tokens.ground, paper: tokens.panel },
    text: { primary: tokens.text, secondary: tokens.muted },
    divider: 'rgba(255,255,255,0.08)',
    action: { hover: tokens.hover, selected: tokens.raised },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: font,
    h5: { fontWeight: 700, letterSpacing: '-0.02em' },
    h6: { fontWeight: 700, letterSpacing: '-0.01em' },
  },
  overrides: {
    MuiPaper: {
      root: { backgroundImage: 'none' },
      elevation1: { boxShadow: 'none' },
    },
    MuiAppBar: {
      colorSecondary: {
        backgroundColor: tokens.ground,
        color: tokens.text,
        boxShadow: 'none',
      },
      colorPrimary: {
        backgroundColor: tokens.ground,
        color: tokens.text,
        boxShadow: 'none',
      },
    },
    MuiButton: {
      containedPrimary: {
        color: '#000',
        fontWeight: 700,
        borderRadius: 999,
        boxShadow: 'none',
        transition:
          'transform 160ms cubic-bezier(.2,.7,.2,1), background-color 160ms',
        '&:hover': { transform: 'scale(1.03)', boxShadow: 'none' },
        '&:active': { transform: 'scale(0.98)' },
      },
      textPrimary: { color: tokens.text },
    },
    MuiTableRow: {
      root: {
        transition: 'background-color 120ms',
        '&:hover': { backgroundColor: 'rgba(255,255,255,0.1)' },
      },
      head: { '&:hover': { backgroundColor: 'transparent' } },
    },
    MuiTableCell: {
      root: { borderBottomColor: 'transparent', padding: '8px 16px' },
      head: {
        color: tokens.muted,
        fontWeight: 500,
        fontSize: 12,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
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
      cardContents: { alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' },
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
        boxShadow: '0 4px 60px rgba(0,0,0,0.5)',
      },
      content: { paddingBottom: 0 },
      recordName: {
        fontSize: 'clamp(32px, 5.2vw, 72px)',
        fontWeight: 900,
        lineHeight: 1.05,
        letterSpacing: '-0.04em',
        margin: '4px 0 8px',
      },
      recordArtist: {
        fontSize: 14,
        fontWeight: 700,
        '& a': { color: 'inherit' },
      },
      recordMeta: { color: tokens.muted, fontSize: 14 },
    },
    MuiChip: { root: { backgroundColor: tokens.raised } },
    RaLayout: {
      root: { backgroundColor: tokens.ground },
      content: {
        backgroundColor: tokens.panel,
        borderRadius: 14,
        margin: '0 8px 8px 0',
        padding: 0,
        minWidth: 0,
        overflow: 'hidden',
      },
      contentWithSidebar: { padding: '0 0 0 8px' },
    },
    RaSidebar: {
      fixed: { backgroundColor: tokens.panel, borderRadius: 14 },
    },
    RaMenuItemLink: {
      root: {
        color: tokens.muted,
        borderRadius: 8,
        margin: '1px 8px',
        transition: 'color 140ms, background-color 140ms',
        '&:hover': { color: tokens.text, backgroundColor: tokens.raised },
      },
      active: { color: tokens.text, backgroundColor: tokens.raised },
      icon: { color: 'inherit' },
    },
    NDLogin: {
      systemNameLink: { color: accent },
      card: { minWidth: 300, backgroundColor: tokens.panel },
      welcome: { color: tokens.text },
      button: { boxShadow: 'none' },
    },
  },
  player: { theme: 'dark', stylesheet: '' },
})

export default spotifyTheme
