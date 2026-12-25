import { useEffect, useRef, useState } from 'react'
import { useTranslate } from 'react-admin'
import { Button, InputLabel } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { getShellAccent, setAccentColor } from '../layout/layoutPreference'

const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    margin: theme.spacing(1, 0),
  },
  picker: {
    width: 48,
    height: 32,
    padding: 0,
    border: 'none',
    background: 'none',
    cursor: 'pointer',
  },
}))

export const SelectAccent = () => {
  const translate = useTranslate()
  const classes = useStyles()
  const hasPersonalAccent = !!localStorage.getItem('accent')
  const [color, setColor] = useState(getShellAccent)
  const inputRef = useRef(null)

  // The native 'change' event fires when the picker closes; 'input' fires on every drag step.
  useEffect(() => {
    const input = inputRef.current
    const commit = (event) => {
      setAccentColor(event.target.value)
      window.location.reload()
    }
    input.addEventListener('change', commit)
    return () => input.removeEventListener('change', commit)
  }, [])

  return (
    <div className={classes.root}>
      <InputLabel shrink>
        {translate('menu.personal.accent.name', { _: 'Accent colour' })}
      </InputLabel>
      <input
        ref={inputRef}
        type="color"
        className={classes.picker}
        value={color}
        onChange={(event) => setColor(event.target.value)}
      />
      {hasPersonalAccent && (
        <Button
          size="small"
          onClick={() => {
            setAccentColor('')
            window.location.reload()
          }}
        >
          {translate('menu.personal.accent.reset', {
            _: 'Reset to default',
          })}
        </Button>
      )}
    </div>
  )
}
