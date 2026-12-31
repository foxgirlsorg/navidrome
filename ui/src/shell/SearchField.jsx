import React, { useEffect, useRef, useState } from 'react'
import { useHistory, useLocation } from 'react-router-dom'
import { useTranslate } from 'react-admin'
import { IconButton } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { shellTokens } from '../themes/spotifyLayout'
import { CloseIcon, SearchIcon } from './icons'
import { SEARCH_PATH, searchText } from './searchPath'

const WAIT_MS = 250

const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
    alignItems: 'center',
    height: 44,
    width: '100%',
    boxSizing: 'border-box',
    paddingLeft: 14,
    borderRadius: 22,
    color: theme.palette.text.secondary,
    backgroundColor: shellTokens.raised,
    '&:hover': { backgroundColor: shellTokens.hover },
    '&:focus-within': {
      outline: `2px solid ${theme.palette.text.primary}`,
    },
    '& svg': { fontSize: 20, flexShrink: 0 },
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: '0 12px',
    border: 0,
    outline: '0 !important',
    background: 'none',
    font: 'inherit',
    fontSize: 15,
    color: theme.palette.text.primary,
    '&::placeholder': { color: theme.palette.text.secondary, opacity: 1 },
    '&::-webkit-search-cancel-button': { display: 'none' },
    // Smaller text makes iOS zoom into the page.
    [theme.breakpoints.down('sm')]: { fontSize: 16 },
  },
}))

// Searches the whole library. The text lives in the address, so Back returns to the results.
const SearchField = ({ autoFocus, hotkey }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const history = useHistory()
  const { pathname, search } = useLocation()
  const here = pathname === SEARCH_PATH
  const shown = here ? searchText(search) : ''
  const [text, setText] = useState(shown)
  const input = useRef(null)
  const timer = useRef(null)
  const label = translate('shell.searchPlaceholder')

  useEffect(() => {
    // Not while typing: the address trails the text.
    if (!timer.current) setText(shown)
  }, [shown])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!hotkey) return undefined
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
        input.current?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hotkey])

  const go = (value) => {
    clearTimeout(timer.current)
    timer.current = null
    const q = value.trim()
    if (!here && !q) return
    const to = q ? `${SEARCH_PATH}?q=${encodeURIComponent(q)}` : SEARCH_PATH
    if (history.location.pathname === SEARCH_PATH) history.replace(to)
    else history.push(to)
  }
  const change = (value) => {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go(value), WAIT_MS)
  }

  return (
    <form
      role="search"
      className={classes.root}
      onSubmit={(e) => {
        e.preventDefault()
        go(text)
      }}
    >
      <SearchIcon />
      <input
        ref={input}
        type="search"
        className={classes.input}
        placeholder={label}
        aria-label={label}
        title={hotkey ? 'Ctrl+K' : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        value={text}
        onChange={(e) => change(e.target.value)}
      />
      {text && (
        <IconButton
          size="small"
          style={{ marginRight: 8 }}
          color="inherit"
          aria-label={translate('ra.action.clear_input_value')}
          onClick={() => {
            setText('')
            go('')
            input.current?.focus()
          }}
        >
          <CloseIcon />
        </IconButton>
      )}
    </form>
  )
}

export default SearchField
