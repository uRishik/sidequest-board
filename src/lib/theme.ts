import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

/**
 * Colours the browser's own bar on phones to match the top of each screen.
 * Must match --table in index.css and the first sheet of the opening.
 */
const BAR = {
  home: { light: '#ff4b33', dark: '#15123a' },
  board: { light: '#eceeff', dark: '#15123a' },
}

/** public/theme.js sets the starting theme before the first paint. */
export function useTheme(screen: keyof typeof BAR) {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )

  useEffect(() => {
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', BAR[screen][theme])
  }, [screen, theme])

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
