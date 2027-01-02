# Kaddo Desktop — User Guide (English)

Kaddo Desktop lets you browse and administer a Kaddo project's knowledge — Work Items, Planning,
Reports, Audit, Integrations and more — as a Windows app, without using a terminal. It reuses the
same Kaddo Admin interface you get from `kaddo admin`.

## Requirements

- Windows 10/11 (x64).
- A local Kaddo project folder (one that contains a `.kaddo/config.yml`).
- **No** separate install of Node.js, npm or the Kaddo CLI is required — the app is self-contained.

## Installing

1. Run `KaddoDesktop-Setup.exe`.
2. The installer is **not code-signed** (no certificate yet), so **Windows SmartScreen will warn** on
   first run. Choose *More info → Run anyway* if you trust the source. The app is not presented as
   signed.
3. Kaddo Desktop installs for the current user under `%LOCALAPPDATA%\KaddoDesktop` and launches.

## Opening a project

1. On the welcome screen, click **Open existing Kaddo project…** and pick a folder in Windows
   Explorer, or click a **recent project**.
2. The app verifies the folder is a valid Kaddo project (it must contain `.kaddo/config.yml`). If it
   is not, you get a clear message and can pick another folder.
3. Once validated, Kaddo Desktop starts a local, loopback-only backend and shows the Kaddo Admin UI
   for that project. The information matches exactly what `kaddo admin` shows for the same project.

## Switching projects / recent projects

- The last opened project and your recent projects are remembered (stored only as local app
  settings, never as project data).
- Opening another project cleanly stops the previous backend first, so data and sessions are never
  mixed between projects.
- If a remembered project folder is missing or no longer valid, the app tells you instead of
  assuming it is still there.

## Closing

Close the window normally. The local backend is shut down cleanly (sessions invalidated, server and
SQLite closed) — no background processes are left running.

## What it does NOT do (v1 scope)

- No Git operations (pull/push/commit), no PR publishing.
- No multi-user collaboration or remote server.
- Does not create or modify your project's source; opening/closing a project never runs Git.
- Audit features that need external tools (e.g. Docker) are not run by Desktop; availability is
  reported, nothing is installed.
- Guided initialization of a non-Kaddo folder is out of v1 scope (you open existing projects).
- No auto-updates; no macOS/Linux builds yet.

## Troubleshooting

| Symptom | What to do |
|---|---|
| SmartScreen blocks the installer | The build is unsigned; *More info → Run anyway* if you trust the source. |
| "not an initialized Kaddo project" | Pick a folder that contains `.kaddo/config.yml`, or initialize it first with the Kaddo CLI. |
| A recent project won't open | The folder may have moved/been deleted; pick it again from Explorer. |
| The window stays blank | The backend may still be starting; it waits for readiness before showing content — give it a moment, then reopen. |
| Uninstall leaves a folder | Uninstall via *Settings → Apps*; Squirrel may leave `%LOCALAPPDATA%\KaddoDesktop` — it can be deleted manually. |

## Uninstalling

Use Windows *Settings → Apps → Kaddo Desktop → Uninstall*. Your project folders and their data are
independent of the install location and are not removed.
