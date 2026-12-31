import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { makeStyles } from '@material-ui/core/styles'
import { ticks } from './statsData'

const HEIGHT = 200
const TOP = 10
const BOTTOM = 24
const LEFT = 44

const useStyles = makeStyles((theme) => ({
  plot: { position: 'relative', height: HEIGHT },
  svg: { display: 'block', overflow: 'visible' },
  grid: { stroke: theme.palette.divider, strokeWidth: 1 },
  axis: {
    fill: theme.palette.text.secondary,
    fontSize: 12,
    fontVariantNumeric: 'tabular-nums',
  },
  mark: { fill: theme.palette.primary.main },
  dim: { opacity: 0.45 },
  line: {
    fill: 'none',
    stroke: theme.palette.primary.main,
    strokeWidth: 2,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  },
  wash: { fill: theme.palette.primary.main, opacity: 0.1 },
  cursor: { stroke: theme.palette.text.secondary, strokeWidth: 1 },
  dot: {
    fill: theme.palette.primary.main,
    stroke: theme.palette.background.paper,
    strokeWidth: 2,
  },
  tip: {
    position: 'absolute',
    zIndex: 2,
    pointerEvents: 'none',
    padding: '4px 8px',
    borderRadius: 4,
    whiteSpace: 'nowrap',
    fontSize: 12,
    lineHeight: '18px',
    color: theme.palette.text.secondary,
    backgroundColor: theme.palette.background.default,
    border: `1px solid ${theme.palette.divider}`,
    '& b': {
      color: theme.palette.text.primary,
      fontWeight: 600,
      marginRight: 6,
    },
  },
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
  },
  bars: { listStyle: 'none', margin: 0, padding: 0 },
  bar: { padding: '7px 0' },
  barText: {
    display: 'flex',
    gap: 12,
    fontSize: 14,
    lineHeight: '20px',
    '& a': {
      color: 'inherit',
      textDecoration: 'none',
      '&:hover, &:focus-visible': { textDecoration: 'underline' },
    },
  },
  barName: {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  barNote: { color: theme.palette.text.secondary },
  barValue: { flexShrink: 0, fontVariantNumeric: 'tabular-nums' },
  track: {
    height: 4,
    marginTop: 5,
    borderRadius: 2,
    backgroundColor: theme.palette.action.selected,
  },
  fill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.palette.text.secondary,
  },
  heat: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: '36px repeat(24, minmax(0, 1fr))',
    gridTemplateRows: `repeat(7, 1fr) ${BOTTOM}px`,
    gap: 2,
    height: HEIGHT,
    fontSize: 12,
    color: theme.palette.text.secondary,
  },
  day: { alignSelf: 'center', lineHeight: 1 },
  cell: {
    position: 'relative',
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: theme.palette.action.selected,
    '&:hover': { outline: `1px solid ${theme.palette.text.primary}` },
  },
  heatFill: {
    position: 'absolute',
    inset: 0,
    backgroundColor: theme.palette.primary.main,
  },
  hour: { alignSelf: 'end', whiteSpace: 'nowrap', lineHeight: '16px' },
}))

const useWidth = () => {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => setWidth(el.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

const Tip = ({ x, y, width, value, label }) => {
  const classes = useStyles()
  const right = x > width / 2
  return (
    <div
      className={classes.tip}
      style={{
        top: y,
        ...(right ? { right: width - x + 8 } : { left: x + 8 }),
      }}
    >
      <b>{value}</b>
      {label}
    </div>
  )
}

// Points of a chart in words, for screen readers.
const DataTable = ({ title, points, format }) => {
  const classes = useStyles()
  return (
    <table className={classes.hidden}>
      <caption>{title}</caption>
      <tbody>
        {points.map((p, i) => (
          <tr key={i}>
            <th scope="row">{p.label}</th>
            <td>{format(p.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const TimeOrGroupChart = ({ kind, title, points, format, tickFormat }) => {
  const classes = useStyles()
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const yTicks = ticks(Math.max(...points.map((p) => p.value), 0))
  const top = yTicks[yTicks.length - 1]
  const plotWidth = Math.max(0, width - LEFT)
  const base = HEIGHT - BOTTOM
  const y = (v) => base - (v / top) * (base - TOP)
  const slot = plotWidth / points.length
  const x = (i) => LEFT + slot * (i + 0.5)
  const barWidth = Math.max(1, Math.min(24, slot - 2))
  const widest = Math.max(...points.map((p) => (p.tick || p.label).length))
  const every = Math.max(1, Math.ceil((widest * 7 + 14) / slot))

  const onMove = (e) => {
    const left = e.currentTarget.getBoundingClientRect().left
    const i = Math.floor((e.clientX - left - LEFT) / slot)
    setHover(i >= 0 && i < points.length ? i : null)
  }

  const column = (value, i) => {
    const h = base - y(value)
    const r = Math.min(4, h, barWidth / 2)
    const l = x(i) - barWidth / 2
    return `M${l},${base}v${r - h}q0,${-r} ${r},${-r}h${barWidth - 2 * r}q${r},0 ${r},${r}v${h - r}z`
  }
  const path = points.map((p, i) => `${x(i)},${y(p.value)}`).join('L')

  return (
    <div
      ref={ref}
      className={classes.plot}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => setHover(null)}
    >
      {width > 0 && (
        <svg
          className={classes.svg}
          width={width}
          height={HEIGHT}
          aria-hidden="true"
        >
          {yTicks.map((t) => (
            <g key={t}>
              <line
                className={classes.grid}
                x1={LEFT}
                x2={width}
                y1={y(t)}
                y2={y(t)}
              />
              <text
                className={classes.axis}
                x={LEFT - 8}
                y={y(t) + 4}
                textAnchor="end"
              >
                {(tickFormat || format)(t)}
              </text>
            </g>
          ))}
          {kind === 'line' ? (
            <>
              <path
                className={classes.wash}
                d={`M${x(0)},${base}L${path}L${x(points.length - 1)},${base}z`}
              />
              <path className={classes.line} d={`M${path}`} />
              {hover !== null && (
                <>
                  <line
                    className={classes.cursor}
                    x1={x(hover)}
                    x2={x(hover)}
                    y1={TOP}
                    y2={base}
                  />
                  <circle
                    className={classes.dot}
                    cx={x(hover)}
                    cy={y(points[hover].value)}
                    r={5}
                  />
                </>
              )}
              {points.length === 1 && (
                // A line needs two points, so a single one would draw nothing.
                <circle
                  className={classes.dot}
                  cx={x(0)}
                  cy={y(points[0].value)}
                  r={5}
                />
              )}
            </>
          ) : (
            points.map(
              (p, i) =>
                p.value > 0 && (
                  <path
                    key={i}
                    className={`${classes.mark} ${hover !== null && hover !== i ? classes.dim : ''}`}
                    d={column(p.value, i)}
                  />
                ),
            )
          )}
          {points.map(
            (p, i) =>
              i % every === 0 && (
                <text
                  key={i}
                  className={classes.axis}
                  x={x(i)}
                  y={HEIGHT - 4}
                  textAnchor="middle"
                >
                  {p.tick || p.label}
                </text>
              ),
          )}
        </svg>
      )}
      {hover !== null && points[hover] && (
        <Tip
          x={x(hover)}
          y={Math.max(0, y(points[hover].value) - 32)}
          width={width}
          value={format(points[hover].value)}
          label={points[hover].label}
        />
      )}
      <DataTable title={title} points={points} format={format} />
    </div>
  )
}

export const ColumnChart = (props) => (
  <TimeOrGroupChart kind="columns" {...props} />
)

export const LineChart = (props) => <TimeOrGroupChart kind="line" {...props} />

// Rows of { key, name, note, value, text, to }, each with a bar relative to the largest value.
export const BarList = ({ rows }) => {
  const classes = useStyles()
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className={classes.bars}>
      {rows.map((r) => (
        <li key={r.key} className={classes.bar}>
          <div className={classes.barText}>
            <span className={classes.barName} title={r.name}>
              {r.to ? <Link to={r.to}>{r.name}</Link> : r.name}
              {r.note && <span className={classes.barNote}> {r.note}</span>}
            </span>
            <span className={classes.barValue}>{r.text}</span>
          </div>
          <div className={classes.track}>
            <div
              className={classes.fill}
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export const WeekHeatmap = ({ grid, days, title, format }) => {
  const classes = useStyles()
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const max = Math.max(...grid.flat(), 1)
  const hourName = (h) => `${String(h).padStart(2, '0')}:00`

  const show = (e, day, hour) => {
    const { offsetLeft, offsetTop, offsetWidth } = e.currentTarget
    setHover({ x: offsetLeft + offsetWidth / 2, y: offsetTop, day, hour })
  }

  return (
    <div
      ref={ref}
      className={classes.heat}
      role="img"
      aria-label={title}
      onPointerLeave={() => setHover(null)}
    >
      {grid.map((hours, day) => (
        <React.Fragment key={day}>
          <span className={classes.day}>{days[day]}</span>
          {hours.map((plays, hour) => (
            <div
              key={hour}
              className={classes.cell}
              onPointerEnter={(e) => show(e, day, hour)}
            >
              {plays > 0 && (
                <div
                  className={classes.heatFill}
                  style={{ opacity: 0.15 + 0.85 * (plays / max) }}
                />
              )}
            </div>
          ))}
        </React.Fragment>
      ))}
      <span />
      {grid[0].map((_, hour) => (
        <span key={hour} className={classes.hour}>
          {hour % 6 === 0 ? hourName(hour) : ''}
        </span>
      ))}
      {hover && (
        <Tip
          x={hover.x}
          y={Math.max(0, hover.y - 32)}
          width={width}
          value={format(grid[hover.day][hover.hour])}
          label={`${days[hover.day]} ${hourName(hover.hour)}`}
        />
      )}
    </div>
  )
}
