import React from 'react'
import { useMediaQuery } from '@material-ui/core'
import { useTranslate } from 'react-admin'
import config from '../config'
import { getLayoutPreference } from '../layout/layoutPreference'

export const Title = ({ subTitle, args }) => {
  const translate = useTranslate()
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const text = translate(subTitle, { ...args, _: subTitle })

  // The new layout shows the page name alone, as a heading
  if (isDesktop && getLayoutPreference() === 'classic') {
    return (
      <span>
        {config.siteName} {text ? ` - ${text}` : ''}
      </span>
    )
  }
  return <span>{text ? text : config.siteName}</span>
}
