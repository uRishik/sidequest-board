// Runs before first paint so the page never flashes the wrong theme.
// A separate file (not inline) keeps the Content-Security-Policy strict.
;(function () {
  var saved = null
  try {
    saved = localStorage.getItem('sidequest-theme')
  } catch {
    // Storage can be blocked; fall back to the system setting.
  }
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  if (dark) document.querySelector('meta[name=theme-color]').content = '#232a5c'
})()
