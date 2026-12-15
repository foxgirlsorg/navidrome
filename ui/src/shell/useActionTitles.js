import { useEffect } from 'react'

// Page action buttons are icon-only in the shell; keep their text as a tooltip.
export const useActionTitles = (ref) => {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const apply = () =>
      el.querySelectorAll('.MuiToolbar-root .MuiButton-root').forEach((b) => {
        const text = b.textContent?.trim()
        if (text && !b.title) b.title = text
      })
    apply()
    const obs = new MutationObserver(apply)
    obs.observe(el, { childList: true, subtree: true })
    return () => obs.disconnect()
  }, [ref])
}
