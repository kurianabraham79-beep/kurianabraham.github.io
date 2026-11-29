import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // three.js / R3F are only reachable through the lazy GlobeScene import,
    // so they land in their own on-demand chunk automatically.
  },
})
