# @kaddo/desktop — Kaddo Desktop (Electron)

A Windows desktop shell that lets non-developers browse and administer a Kaddo
project's knowledge without a terminal. It **reuses** the existing Kaddo Admin
frontend (`@kaddo/admin`) and Admin Server (`@kaddo/admin-server`) over Kaddo
Core (`@kaddo/cli`) — there is no parallel UI and no second source of truth.

> Private package. **Not** co-versioned with the five published packages and
> **never** published to npm. Tracked under WI-123 / initiative INI-005.

## How it works

- The Electron **main** process (`src/main/`) is a thin shell. It does **not**
  reuse the CLI's `runAdmin()` (which calls `process.exit()`, opens an external
  browser and installs signal handlers). Instead `admin-adapter.js` reuses the
  maintainable primitives `createAdminServer` and `SQLiteAdminStorage` directly.
- On "Open project", the adapter validates `.kaddo/config.yml`, initializes the
  project's own SQLite DB (`.kaddo/admin/admin.db`), starts Fastify on a free
  **loopback** port, waits for `/api/v1/admin/health`, then points the window at
  the local URL — so the Admin Server's session cookie and CORS/CSRF guards are
  preserved.
- On close / project switch, the backend is stopped cleanly (sessions
  invalidated, Fastify closed, SQLite closed) — no orphan processes.
- Desktop-local settings only (recent projects, window bounds) live in the OS
  user-data directory; project knowledge stays inside each project.

## Security

`contextIsolation: true`, `nodeIntegration: false`, renderer `sandbox: true`,
a minimal typed preload bridge (no Node / no generic IPC), sender validation on
every IPC handler, navigation restricted to the welcome file and the loopback
Admin origin, and all external links routed through `shell.openExternal`.

## Run (development)

Requires the workspace to be built (`@kaddo/admin` and `@kaddo/admin-server`
`dist/`). From the repo root, build once, then from this package:

```
pnpm --filter @kaddo/desktop start
```

## Automated smoke

`KADDO_DESKTOP_SMOKE=<path-to-a-kaddo-project>` runs a headless end-to-end check
of the backend lifecycle and Admin Server reuse under the Electron runtime, then
exits 0 (pass) or 1 (fail), writing `smoke-result.json`.

## Status

Phase 2 (Desktop Foundation) — runnable foundation validated. Packaging
(Electron Forge → unsigned Windows `.exe` installer) and hardening are Phases
4–5 in WI-123. Code signing: no certificate yet, so installers will be
**unsigned** (Windows SmartScreen will warn); they must not be presented as
signed.
