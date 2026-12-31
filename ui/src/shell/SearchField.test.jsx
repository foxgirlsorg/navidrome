import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Router } from 'react-router-dom'
import { createMemoryHistory } from 'history'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SearchField from './SearchField'

vi.mock('react-admin', () => ({ useTranslate: () => (key) => key }))

const setup = (at) => {
  const history = createMemoryHistory({ initialEntries: [at] })
  render(
    <Router history={history}>
      <SearchField hotkey />
    </Router>,
  )
  return { history, input: screen.getByRole('searchbox') }
}
const type = (input, value) => fireEvent.change(input, { target: { value } })
const wait = (ms) => act(() => vi.advanceTimersByTime(ms))

describe('SearchField', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('opens the results once, after typing pauses', () => {
    const { history, input } = setup('/album')
    type(input, 'ki')
    wait(100)
    type(input, 'kit & co')
    wait(200)
    expect(history.location.pathname).toBe('/album')
    wait(100)
    expect(history.location.pathname + history.location.search).toBe(
      '/search?q=kit%20%26%20co',
    )
  })

  it('leaves one step in history however much is typed', () => {
    const { history, input } = setup('/album')
    type(input, 'a')
    wait(300)
    type(input, 'ab')
    wait(300)
    expect(history.location.search).toBe('?q=ab')
    act(() => history.goBack())
    expect(history.location.pathname).toBe('/album')
    expect(input.value).toBe('')
  })

  it('shows the text of the address, and clears it', () => {
    const { history, input } = setup('/search?q=low')
    expect(input.value).toBe('low')
    fireEvent.click(
      screen.getByRole('button', { name: 'ra.action.clear_input_value' }),
    )
    expect(input.value).toBe('')
    expect(history.location.search).toBe('')
  })

  it('takes the focus on Ctrl+K', () => {
    const { input } = setup('/')
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(document.activeElement).toBe(input)
  })
})
