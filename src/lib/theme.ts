import { useState } from 'react'

type Theme = 'light' | 'dark'

/** public/theme.js sets the starting theme before the first paint. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('sidequest-theme', next)
    } catch {
      // Storage can be blocked. The choice then lasts until the tab closes.
    }
    setTheme(next)
  }

  return { theme, toggle }
}
