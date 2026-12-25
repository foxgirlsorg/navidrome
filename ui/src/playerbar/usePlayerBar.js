import { useMediaQuery } from '@material-ui/core'
import { useSelector } from 'react-redux'
import { getLayoutPreference } from '../layout/layoutPreference'

// The classic layout and narrow screens keep the old player.
export const usePlayerBar = () => {
  const wide = useMediaQuery('(min-width:960px)')
  const available = useSelector((s) => !!s.connect)
  return available && wide && getLayoutPreference() !== 'classic'
}
