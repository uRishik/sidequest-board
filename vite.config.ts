import { copyFile } from 'node:fs/promises'
import { join } from 'node:path'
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
    const files = Object.keys(bundle ?? {}).filter(
      (file) => file.endsWith('.woff2') && FONTS.some((font) => file.includes(font)),
    )
    return files.map((file) => ({
      tag: 'link',
      attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: true },
      injectTo: 'head',
    }))
  },
}

/** The picture shown when someone shares the link. It needs a full address, which only the host knows. */
const shareImage: Plugin = {
  name: 'share-image',
  transformIndexHtml: () => {
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
    if (!host) return []
    return [
      { tag: 'meta', attrs: { property: 'og:image', content: `https://${host}/share.jpg` }, injectTo: 'head' },
      {
        tag: 'meta',
        attrs: {
          property: 'og:image:alt',
          content: 'A cut-paper face with a die on its head, and the words Your move',
        },
        injectTo: 'head',
      },
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
    ]
  },
}

/** The host answers a wrong address with this file, and the app inside it says so in its own words. */
const notFoundPage: Plugin = {
  name: 'not-found-page',
  apply: 'build',
  writeBundle: ({ dir }) => copyFile(join(dir!, 'index.html'), join(dir!, '404.html')),
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts, shareImage, notFoundPage],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  test: { include: ['src/**/*.test.ts', 'supabase/tests/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 30_000 },
})
