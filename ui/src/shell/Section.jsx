import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { makeStyles } from '@material-ui/core/styles'
import { pageStyles } from './pageStyles'

const useStyles = makeStyles(pageStyles)

const Section = ({ title, to, onMore, children }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const more = translate('shell.showAll')
  return (
    <section className={classes.section}>
      <div className={classes.sectionHead}>
        <h2 className={classes.sectionTitle}>{title}</h2>
        {to && (
          <Link className={classes.more} to={to}>
            {more}
          </Link>
        )}
        {onMore && (
          <button type="button" className={classes.more} onClick={onMore}>
            {more}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

export default Section
