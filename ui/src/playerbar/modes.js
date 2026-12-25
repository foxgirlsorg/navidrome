import { setPlayMode } from '../actions'

const nextRepeat = {
  order: 'orderLoop',
  orderLoop: 'singleLoop',
  singleLoop: 'order',
  shufflePlay: 'orderLoop',
}

// Shuffle and repeat are one play mode, so only one of them is on.
export const repeatOf = (mode) =>
  ({ orderLoop: 'all', singleLoop: 'one' })[mode]
export const toggleShuffle = (mode) =>
  setPlayMode(mode === 'shufflePlay' ? 'order' : 'shufflePlay')
export const cycleRepeat = (mode) => setPlayMode(nextRepeat[mode] || 'order')
