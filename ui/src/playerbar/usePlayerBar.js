import { useMediaQuery } from '@material-ui/core'
import { useSelector } from 'react-redux'
import { getLayoutPreference } from '../layout/layoutPreference'

// The classic layout keeps the old player.
export const usePlayerBar = () => {
  const available = useSelector((s) => !!s.connect)
  return available && getLayoutPreference() !== 'classic'
}

export const useNarrow = () =>
  useMediaQuery('(max-width:959.95px)', { noSsr: true })
