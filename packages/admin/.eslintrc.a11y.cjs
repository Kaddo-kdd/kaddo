// Focused accessibility gate for the Admin SPA (MAINT-C5, INI-004).
//
// The repo-root lint (`eslint packages --ext .ts`) has NEVER covered `.tsx`,
// so the Admin React tree has never been linted. Turning on the root config
// for `.tsx` would surface hundreds of unrelated (non-a11y) findings in one
// go. To keep this PR reviewable and its scope honest, this config is an
// a11y-ONLY gate: it extends `plugin:jsx-a11y/recommended` and nothing else,
// and it is run in isolation via `--no-eslintrc --config` so it neither
// inherits the root TypeScript rules nor changes how the root lint treats
// Admin's `.ts` files. Broadening `.tsx` linting to the full rule set is a
// separate, larger effort (tracked alongside MAINT-C7).
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  // `react-hooks` is registered with every rule OFF. The Admin tree already
  // carries a handful of `// eslint-disable-next-line react-hooks/exhaustive-deps`
  // directives; without the plugin present ESLint would fail on an unknown rule
  // name in those directives. Registering it (rules off) lets the directives
  // resolve while keeping this gate strictly about accessibility.
  plugins: ['jsx-a11y', 'react-hooks'],
  extends: ['plugin:jsx-a11y/recommended'],
  env: { browser: true, es2022: true },
}
