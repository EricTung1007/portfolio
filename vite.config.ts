import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'
import { postIndex } from './vite-post-index'
import { feeds } from './vite-feed'

const commit = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim() } catch { return 'dev' } })()

export default defineConfig({
  plugins: [react(), postIndex(), feeds()],
  base: './',
  define: {
    __BUILD_COMMIT__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? commit),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  build: { target: 'es2022' },
  preview: {
    middleware: (req, res, next) => {
      if (req.url && !req.url.startsWith('/@') && !req.url.startsWith('/src') && !req.url.startsWith('/node_modules') && !req.url.includes('.')) {
        req.url = '/index.html';
      }
      next();
    },
  },
})
