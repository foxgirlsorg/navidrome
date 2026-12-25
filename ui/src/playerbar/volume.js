// Loudness is heard logarithmically, so the knob's position is the square root of
// the gain, as in the old player. Positions, not gains, go between devices.
export const toGain = (position) => Math.min(1, Math.max(0, position)) ** 2
export const toPosition = (gain) => Math.sqrt(gain)
