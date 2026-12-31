import React, { useCallback, useEffect, useState } from 'react'
import { Button } from '@material-ui/core'
// eslint-disable-next-line no-restricted-imports -- summary objects, not REST resources
import httpClient from '../dataProvider/httpClient'
import { REST_URL } from '../consts'
import { useStyles } from './shared'

export const Card = ({ title, note, children }) => {
  const classes = useStyles()
  return (
    <section className={classes.card}>
      <h3 className={classes.cardTitle}>{title}</h3>
      <p className={classes.cardNote}>{note}</p>
      {children}
    </section>
  )
}

export const Figures = ({ items, className = '' }) => {
  const classes = useStyles()
  return (
    <dl className={`${classes.card} ${classes.figures} ${className}`}>
      {items.map(([label, value]) => (
        <div key={label} className={classes.figure}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

// Renders children(data) once the summary at path has loaded.
export const Loaded = ({ path, f, children }) => {
  const classes = useStyles()
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    return httpClient(`${REST_URL}${path}`)
      .then(({ json }) => setData(json))
      .catch(() => setFailed(true))
  }, [path])
  useEffect(() => {
    load()
  }, [load])

  if (failed) {
    return (
      <>
        <p className={classes.message}>{f.t('loadError')}</p>
        <Button variant="outlined" onClick={load}>
          {f.t('retry')}
        </Button>
      </>
    )
  }
  if (!data) {
    return (
      <div className={classes.row} aria-busy="true">
        <div className={`${classes.card} ${classes.placeholder}`} />
        <div className={`${classes.card} ${classes.placeholder}`} />
      </div>
    )
  }
  return children(data)
}
