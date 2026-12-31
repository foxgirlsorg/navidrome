import React from 'react'
import { Provider } from 'react-redux'
import { combineReducers, legacy_createStore as createStore } from 'redux'
import { act, renderHook } from '@testing-library/react-hooks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { connectReducer, connectUi } from '../connect/reducer'
import { useSleepTimer } from './useSleepTimer'

describe('useSleepTimer', () => {
  let audio, store
  beforeEach(() => {
    vi.useFakeTimers()
    audio = Object.assign(new EventTarget(), {
      pause: vi.fn(),
      currentTime: 0,
      duration: 100,
    })
    store = createStore(combineReducers({ connect: connectReducer }))
    renderHook(() => useSleepTimer(audio, 100), {
      wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
    })
  })
  afterEach(() => vi.useRealTimers())
  const set = (sleep) => act(() => void store.dispatch(connectUi({ sleep })))

  it('pauses when the time is up, and turns itself off', () => {
    set({ at: Date.now() + 60000 })
    act(() => void vi.advanceTimersByTime(59000))
    expect(audio.pause).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1000))
    expect(audio.pause).toHaveBeenCalledTimes(1)
    expect(store.getState().connect.sleep).toBeNull()
  })

  it('does not pause after it was turned off', () => {
    set({ at: Date.now() + 60000 })
    set(null)
    act(() => void vi.advanceTimersByTime(120000))
    expect(audio.pause).not.toHaveBeenCalled()
  })

  it('pauses at the end of the song, before the next one starts', () => {
    set({ end: true })
    const at = (time) => {
      audio.currentTime = time
      act(() => void audio.dispatchEvent(new Event('timeupdate')))
    }
    at(99)
    expect(audio.pause).not.toHaveBeenCalled()
    at(99.7)
    expect(audio.pause).toHaveBeenCalledTimes(1)
  })

  it('does not stop a song started long after the timer ran out', () => {
    set({ at: Date.now() - 1000 })
    act(() => void vi.advanceTimersByTime(1000))
    expect(audio.pause).not.toHaveBeenCalled()
    expect(store.getState().connect.sleep).toBeNull()
  })
})
