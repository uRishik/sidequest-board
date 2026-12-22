import { useState } from 'react'

type Theme = 'light' | 'dark'

/** Colours the browser's own bar on phones. Must match --table in index.css and public/theme.js. */
const BAR = { light: '#dbe6fc', dark: '#1b2145' }

/** public/theme.js sets the starting theme before the first paint. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', BAR[next])
    try {
      localStorage.setItem('sidequest-theme', next)
    } catch {
      // Storage can be blocked. The choice then lasts until the tab closes.
    }
    setTheme(next)
  }

  return { theme, toggle }
}
