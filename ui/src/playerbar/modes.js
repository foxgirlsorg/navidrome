import { setPlayMode } from '../actions'

const modes = { off: 'order', all: 'orderLoop', one: 'singleLoop' }
const next = { off: 'all', all: 'one', one: 'off' }

export const repeatOf = (mode) =>
  ({ orderLoop: 'all', singleLoop: 'one' })[mode] || 'off'
export const nextRepeat = (repeat) => next[repeat] || 'off'
export const setRepeat = (repeat) => setPlayMode(modes[repeat] || 'order')
export const cycleRepeat = (mode) => setRepeat(nextRepeat(repeatOf(mode)))
