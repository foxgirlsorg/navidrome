// Shared by the pages the new layout draws itself.
export const pageStyles = (theme) => ({
  page: {
    padding: '8px 24px 32px',
    [theme.breakpoints.down('sm')]: { padding: '0 16px 24px' },
  },
  heading: {
    margin: '0 0 20px',
    fontSize: 28,
    lineHeight: '36px',
    fontWeight: 700,
    letterSpacing: '-0.025em',
    // On phones it shares a line with the account button.
    [theme.breakpoints.down('sm')]: {
      margin: '-46px 176px 14px 0',
      fontSize: 21,
      whiteSpace: 'nowrap',
    },
  },
  section: { marginTop: 36 },
  sectionHead: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    margin: 0,
    fontSize: 20,
    lineHeight: '28px',
    fontWeight: 700,
    letterSpacing: '-0.015em',
  },
  more: {
    padding: '4px 0',
    border: 0,
    background: 'none',
    font: 'inherit',
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.secondary,
    textDecoration: 'none',
    cursor: 'pointer',
    '&:hover': { color: theme.palette.text.primary },
  },
  round: {
    width: 44,
    height: 44,
    padding: 0,
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.background.paper,
    '&:hover': { backgroundColor: theme.palette.action.selected },
  },
  play: {
    width: 48,
    height: 48,
    padding: 0,
    color: theme.palette.primary.contrastText,
    backgroundColor: theme.palette.primary.main,
    transition: 'transform 140ms',
    '&:hover': { backgroundColor: theme.palette.primary.main },
    '&:active': { transform: 'scale(0.96)' },
    '& svg': { fontSize: 28 },
  },
  empty: {
    margin: '48px 0',
    maxWidth: '60ch',
    fontSize: 16,
    color: theme.palette.text.secondary,
  },
})

export const ellipsis = {
  display: 'block',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}
