import React, { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Avatar } from '@material-ui/core'
import { getAvatarUrl, subscribeAvatar } from './avatar'

// Dark, muted colours that keep white initials readable in both themes
const COLORS = [
  '#3949ab',
  '#00796b',
  '#6d4c41',
  '#5e35b1',
  '#ad1457',
  '#1565c0',
  '#2e7d32',
  '#e65100',
]

const colorFor = (key) => {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0
  }
  return COLORS[Math.abs(hash) % COLORS.length]
}

const displayName = (name) =>
  name || localStorage.getItem('name') || localStorage.getItem('username') || ''

const UserAvatar = ({ userId, name, size, className }) => {
  const [src, setSrc] = useState(null)
  const requestId = useRef(0)
  const label = displayName(name)
  const letter = Array.from(label.trim())[0]?.toUpperCase() || '?'

  useEffect(() => {
    let cancelled = false
    const load = () => {
      const id = ++requestId.current
      getAvatarUrl(userId).then((url) => {
        if (!cancelled && id === requestId.current) setSrc(url)
      })
    }
    setSrc(null)
    load()
    const unsubscribe = subscribeAvatar((changedId) => {
      if (changedId === userId) load()
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [userId])

  return (
    <Avatar
      src={src || undefined}
      alt={label}
      className={className}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.45),
        backgroundColor: colorFor(String(userId ?? '')),
        color: '#ffffff',
      }}
    >
      {letter}
    </Avatar>
  )
}

UserAvatar.propTypes = {
  userId: PropTypes.string,
  name: PropTypes.string,
  size: PropTypes.number,
  className: PropTypes.string,
}

UserAvatar.defaultProps = {
  userId: undefined,
  size: 32,
}

// Default userId is resolved at render time so it follows the current login
const UserAvatarWithDefaults = (props) => {
  const userId = props.userId ?? localStorage.getItem('userId')
  return <UserAvatar {...props} userId={userId} />
}

export default UserAvatarWithDefaults
