import React from 'react'
import { useTranslate } from 'react-admin'
import { Button } from '@material-ui/core'
import BlockIcon from '@material-ui/icons/Block'
import { useToggleBlocked } from './useBlocked'

const BlockArtistButton = ({ record, ...rest }) => {
  const translate = useTranslate()
  const [blocked, toggle] = useToggleBlocked(record.id)
  return (
    <Button
      {...rest}
      color={blocked ? 'primary' : 'default'}
      startIcon={<BlockIcon />}
      aria-pressed={blocked}
      onClick={toggle}
    >
      {translate(`resources.artist.actions.${blocked ? 'unblock' : 'block'}`)}
    </Button>
  )
}

export default BlockArtistButton
