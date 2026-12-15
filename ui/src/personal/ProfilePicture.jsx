import React, { useEffect, useRef, useState } from 'react'
import { useNotify, useTranslate } from 'react-admin'
import { Button, Typography } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import UserAvatar from '../common/UserAvatar'
import {
  getAvatarUrl,
  removeAvatar,
  subscribeAvatar,
  uploadAvatar,
} from '../common/avatar'

const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    padding: theme.spacing(2, 2, 0),
  },
  controls: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.5),
    minWidth: 0,
  },
  buttons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
  },
  hiddenInput: {
    display: 'none',
  },
}))

const ACCEPTED_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

const ProfilePicture = () => {
  const translate = useTranslate()
  const notify = useNotify()
  const classes = useStyles()
  const userId = localStorage.getItem('userId')
  const inputRef = useRef(null)
  const [hasPicture, setHasPicture] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const check = () =>
      getAvatarUrl(userId).then((url) => {
        if (!cancelled) setHasPicture(!!url)
      })
    check()
    const unsubscribe = subscribeAvatar((changedId) => {
      if (changedId === userId) check()
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [userId])

  const handleFile = async (event) => {
    const file = event.target.files && event.target.files[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      await uploadAvatar(userId, file)
      notify(
        translate('message.profile_picture_updated', {
          _: 'Profile picture updated',
        }),
      )
    } catch (e) {
      setError(
        translate('message.profile_picture_failed', {
          _: 'Could not update picture. Use an image under 10 MB.',
        }),
      )
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    setBusy(true)
    setError('')
    try {
      await removeAvatar(userId)
      notify(
        translate('message.profile_picture_removed', {
          _: 'Profile picture removed',
        }),
      )
    } catch (e) {
      setError(
        translate('message.profile_picture_remove_failed', {
          _: 'Could not remove picture.',
        }),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={classes.root}>
      <UserAvatar userId={userId} size={72} />
      <div className={classes.controls}>
        <div className={classes.buttons}>
          <Button
            variant="outlined"
            color="primary"
            size="small"
            disabled={busy}
            onClick={() => inputRef.current && inputRef.current.click()}
          >
            {translate('menu.personal.profile_picture.upload', {
              _: 'Upload picture',
            })}
          </Button>
          {hasPicture && (
            <Button size="small" disabled={busy} onClick={handleRemove}>
              {translate('menu.personal.profile_picture.remove', {
                _: 'Remove',
              })}
            </Button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES}
            className={classes.hiddenInput}
            aria-label={translate('menu.personal.profile_picture.upload', {
              _: 'Upload picture',
            })}
            onChange={handleFile}
          />
        </div>
        <Typography variant="caption" color="textSecondary">
          {translate('menu.personal.profile_picture.help', {
            _: 'Shown next to your name. Square images work best.',
          })}
        </Typography>
        {error && (
          <Typography variant="caption" color="error" role="alert">
            {error}
          </Typography>
        )}
      </div>
    </div>
  )
}

export default ProfilePicture
