import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslate } from 'react-admin'
import { IconButton, Menu, MenuItem } from '@material-ui/core'
import { connectUi } from '../connect/reducer'
import { TimerIcon } from '../shell/icons'

const MINUTES = [15, 30, 45, 60, 90]

const SleepTimer = ({ className, onClassName }) => {
  const translate = useTranslate()
  const dispatch = useDispatch()
  const sleep = useSelector((s) => s.connect.sleep)
  const [anchor, setAnchor] = useState(null)
  const set = (value) => {
    dispatch(connectUi({ sleep: value }))
    setAnchor(null)
  }
  const label = !sleep
    ? translate('connect.sleep.title')
    : sleep.end
      ? translate('connect.sleep.stopsAtEnd')
      : translate('connect.sleep.stopsIn', {
          smart_count: Math.max(1, Math.ceil((sleep.at - Date.now()) / 60000)),
        })
  return (
    <>
      <IconButton
        className={`${className || ''} ${(sleep && onClassName) || ''}`}
        aria-label={label}
        aria-haspopup="true"
        aria-pressed={!!sleep}
        title={label}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        <TimerIcon fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        style={{ zIndex: 1400 }}
      >
        {sleep && (
          <MenuItem onClick={() => set(null)}>
            {translate('connect.sleep.off')}
          </MenuItem>
        )}
        {MINUTES.map((m) => (
          <MenuItem key={m} onClick={() => set({ at: Date.now() + m * 60000 })}>
            {translate('connect.sleep.minutes', { smart_count: m })}
          </MenuItem>
        ))}
        <MenuItem onClick={() => set({ end: true })}>
          {translate('connect.sleep.end')}
        </MenuItem>
      </Menu>
    </>
  )
}

export default SleepTimer
