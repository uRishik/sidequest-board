import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const FONTS = ['rubik-latin-wght', 'dela-gothic-one-latin-400']

/** Asks for the fonts along with the styles, so the text is not laid out twice. */
const preloadFonts: Plugin = {
  name: 'preload-fonts',
  transformIndexHtml: (_html, { bundle }) => {
    const files = Object.keys(bundle ?? {}).filter((file) => file.endsWith('.woff2') && FONTS.some((font) => file.includes(font)))
    return files.map((file) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: true }, injectTo: 'head' }))
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  test: { include: ['src/**/*.test.ts', 'supabase/tests/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 30_000 },
})
