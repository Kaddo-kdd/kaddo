import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Use an explicit (empty) tsconfig for transforms so Vite does not try to read and resolve the
  // per-app tsconfig.json files (apps/docs extends `astro/tsconfigs/strict`, which Vite cannot
  // resolve from the repo root). Our tests need no special compiler options.
  esbuild: {
    tsconfigRaw: '{}',
    // Admin components use the automatic JSX runtime (no `import React`), matching the Vite app
    // build. esbuild defaults to the classic runtime, which would throw "React is not defined"
    // whenever a component is actually rendered in a test.
    jsx: 'automatic',
    jsxDev: false,
  },
  test: {
    include: ['packages/**/tests/**/*.test.ts', 'apps/**/tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    coverage: {
      // Visibility first: emit lcov (for Sonar/CI import) + a text summary. No thresholds/gate yet.
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: './coverage',
      include: ['packages/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts', '**/tests/**', '**/dist/**'],
    },
  },
})
