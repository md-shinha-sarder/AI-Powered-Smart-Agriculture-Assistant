import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

const rootDir = dirname(fileURLToPath(import.meta.url))
const backendPort = Number(process.env.PORT || 3001)
const backendTarget = `http://127.0.0.1:${backendPort}`

// https://vite.dev/config/
export default defineConfig({
  root: resolve(rootDir, 'frontend'),
  envDir: rootDir,
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/api': { target: backendTarget, changeOrigin: true },
      '/uploads': { target: backendTarget, changeOrigin: true },
    },
  },
})
