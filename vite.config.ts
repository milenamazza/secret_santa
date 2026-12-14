import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { readFileSync } from 'node:fs'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'startup-recovery',
      transformIndexHtml: {
        order: 'post',
        handler: () => [
          {
            tag: 'meta',
            attrs: { name: 'app-build', content: process.env.GITHUB_SHA || 'local' },
            injectTo: 'head-prepend',
          },
          {
            tag: 'script',
            children: readFileSync(new URL('./scripts/startup.js', import.meta.url), 'utf8'),
            injectTo: 'head-prepend',
          },
        ],
      },
    },
  ],
  base: loadEnv(mode, process.cwd(), '').VITE_BASE_PATH || '/',
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20000 },
}))
