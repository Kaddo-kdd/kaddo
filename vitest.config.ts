import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Use an explicit (empty) tsconfig for transforms so Vite does not try to read and resolve the
  // per-app tsconfig.json files (apps/docs extends `astro/tsconfigs/strict`, which Vite cannot
  // resolve from the repo root). Our tests need no special compiler options.
  esbuild: {
    tsconfigRaw: '{}',
  },
  test: {
    include: ['packages/**/tests/**/*.test.ts', 'apps/**/tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
})
