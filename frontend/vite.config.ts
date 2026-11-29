import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths: the same build works on GitHub Pages (/waterdashboard/) and at a root.
  base: './',
  plugins: [react()],
  build: {
    // MapLibre alone is ~1.1 MB; it is already split into its own lazily loaded chunk.
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // e2e/ holds Playwright browser checks, run separately with npm run test:e2e.
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
