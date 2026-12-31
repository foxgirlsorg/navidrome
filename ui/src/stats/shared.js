import { useMemo } from 'react'
import { useLocale, useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'

const GAP = 14

export const useStyles = makeStyles((theme) => {
  const oneColumn = theme.breakpoints.down('sm')
  return {
    root: { padding: '0 20px 40px', color: theme.palette.text.primary },
    title: {
      margin: 0,
      fontSize: 28,
      lineHeight: '34px',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    section: {
      margin: '40px 0 0',
      fontSize: 20,
      lineHeight: '26px',
      fontWeight: 600,
      letterSpacing: '-0.015em',
    },
    summary: {
      margin: '4px 0 20px',
      fontSize: 14,
      lineHeight: '20px',
      color: theme.palette.text.secondary,
    },
    row: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: GAP,
      marginBottom: GAP,
      [oneColumn]: { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
    three: {
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      [theme.breakpoints.down('md')]: {
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        '& > :last-child': { gridColumn: '1 / -1' },
      },
      [oneColumn]: { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
    card: {
      minWidth: 0,
      padding: 20,
      borderRadius: 8,
      backgroundColor: theme.palette.background.paper,
      [theme.breakpoints.down('xs')]: { padding: 16 },
    },
    cardTitle: {
      margin: 0,
      fontSize: 14,
      lineHeight: '20px',
      fontWeight: 600,
    },
    cardNote: {
      margin: '0 0 14px',
      fontSize: 13,
      lineHeight: '20px',
      minHeight: 20,
      color: theme.palette.text.secondary,
    },
    figures: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      alignContent: 'space-between',
      gap: '24px 16px',
      margin: 0,
      [theme.breakpoints.down('xs')]: {
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      },
    },
    four: {
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      marginBottom: GAP,
      [oneColumn]: {
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      },
    },
    figure: {
      display: 'flex',
      flexDirection: 'column',
      '& dt': {
        fontSize: 13,
        lineHeight: '20px',
        color: theme.palette.text.secondary,
      },
      '& dd': {
        margin: 0,
        fontSize: 28,
        lineHeight: '34px',
        fontWeight: 600,
        letterSpacing: '-0.015em',
        fontVariantNumeric: 'tabular-nums',
      },
    },
    total: {
      margin: '0 0 14px',
      fontSize: 36,
      lineHeight: '42px',
      fontWeight: 600,
      letterSpacing: '-0.02em',
      fontVariantNumeric: 'tabular-nums',
    },
    parts: { display: 'flex', gap: 2, height: 12, marginBottom: 12 },
    part: { minWidth: 3, borderRadius: 2 },
    legend: { listStyle: 'none', margin: 0, padding: 0 },
    legendRow: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 10,
      fontSize: 14,
      lineHeight: '26px',
    },
    swatch: { width: 10, height: 10, borderRadius: 2, flexShrink: 0 },
    legendNote: {
      flex: 1,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      fontSize: 13,
      color: theme.palette.text.secondary,
    },
    number: { fontVariantNumeric: 'tabular-nums' },
    music: { backgroundColor: theme.palette.primary.main },
    covers: { backgroundColor: theme.palette.text.primary },
    database: { backgroundColor: theme.palette.text.secondary, opacity: 0.6 },
    message: { fontSize: 14, color: theme.palette.text.secondary },
    placeholder: { minHeight: 240 },
    wide: { gridTemplateColumns: 'minmax(0, 1fr)' },
    back: { color: theme.palette.text.primary },
  }
})

export const useFormats = () => {
  const locale = useLocale()
  const translate = useTranslate()
  return useMemo(() => {
    const integer = new Intl.NumberFormat(locale)
    const compact = new Intl.NumberFormat(locale, { notation: 'compact' })
    const date = (options) => {
      const f = new Intl.DateTimeFormat(locale, options)
      return (d) => f.format(d)
    }
    return {
      t: (key, options) => translate(`stats.${key}`, options),
      int: (n) => integer.format(n),
      tick: (n) => (n < 10000 ? integer.format(n) : compact.format(n)),
      percent: (n) =>
        new Intl.NumberFormat(locale, {
          style: 'percent',
          maximumFractionDigits: n > 0 && n < 0.01 ? 1 : 0,
        }).format(n),
      weekday: date({ weekday: 'short' }),
      period: {
        day: [
          date({ day: 'numeric', month: 'short', year: 'numeric' }),
          date({ day: 'numeric', month: 'short' }),
        ],
        month: [
          date({ month: 'long', year: 'numeric' }),
          date({ month: 'short', year: '2-digit' }),
        ],
        year: [date({ year: 'numeric' }), date({ year: 'numeric' })],
      },
    }
  }, [locale, translate])
}

export const periodPoints = ({ unit, periods }, field, f) =>
  periods.map((p) => ({
    label: f.period[unit][0](p.date),
    tick: f.period[unit][1](p.date),
    value: p[field],
  }))
