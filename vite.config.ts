import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Asks for the font along with the styles, so the text is not laid out twice. */
const preloadFont: Plugin = {
  name: 'preload-font',
  transformIndexHtml: (_html, { bundle }) => {
    const font = Object.keys(bundle ?? {}).find((file) => file.includes('rubik-latin-wght'))
    return font ? [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${font}`, crossorigin: true }, injectTo: 'head' }] : []
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFont],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  test: { include: ['src/**/*.test.ts', 'supabase/tests/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 30_000 },
})
