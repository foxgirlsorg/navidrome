import { SelectInput, useTranslate } from 'react-admin'
import { setLayoutPreference } from '../layout/layoutPreference'

export const SelectLayout = (props) => {
  const translate = useTranslate()
  const stored = localStorage.getItem('layout')
  const current = ['spotify', 'classic'].includes(stored) ? stored : ''
  const choices = [
    {
      id: '',
      name: translate('menu.personal.layout.options.default', {
        _: 'Default (set by admin)',
      }),
    },
    {
      id: 'spotify',
      name: translate('menu.personal.layout.options.spotify', {
        _: 'Spotify-style',
      }),
    },
    {
      id: 'classic',
      name: translate('menu.personal.layout.options.classic', {
        _: 'Classic',
      }),
    },
  ]

  return (
    <SelectInput
      {...props}
      source="layout"
      label={translate('menu.personal.layout.name', { _: 'Layout' })}
      defaultValue={current}
      choices={choices}
      translateChoice={false}
      onChange={(event) => {
        setLayoutPreference(event.target.value)
        window.location.reload()
      }}
    />
  )
}
