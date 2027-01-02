---
title: Kaddo Desktop
description: Browse and administer a Kaddo project's knowledge as a Windows app — no terminal — reusing the Kaddo Admin interface.
---

**Kaddo Desktop** lets you browse and administer a Kaddo project's knowledge — Work Items,
Planning, Reports, Audit, Integrations and more — as a Windows application, without a terminal.
It reuses the exact same Kaddo Admin interface you get from [`kaddo admin`](/commands/admin/),
so there is no parallel UI and no second source of truth.

It is aimed at non-technical profiles (PMs, BAs, POs) who need to consult and maintain project
knowledge without installing Node.js, npm or the Kaddo CLI.

## Requirements

- Windows 10/11 (x64).
- A local Kaddo project folder (one that contains `.kaddo/config.yml`).
- **No** separate install of Node.js, npm or the Kaddo CLI — the app is self-contained.

## Install

1. Download and run `KaddoDesktop-Setup.exe` from the latest **Kaddo Desktop** release on the
   [repository's Releases page](https://github.com/Kaddo-kdd/kaddo/releases) (desktop builds are
   tagged `desktop-v*`, separate from the `v*` library releases).
2. If the build is **not code-signed**, Windows **SmartScreen** will warn on first run. Choose
   *More info → Run anyway* if you trust the source. The app is never presented as signed when it
   isn't.
3. Kaddo Desktop installs for the current user under `%LOCALAPPDATA%\KaddoDesktop` and opens.

## Verify your download (optional)

Each Kaddo Desktop release attaches a `SHA256SUMS` catalog, and — once signing is provisioned —
a `SHA256SUMS.minisig` signature and the `release-signing-key.pub` public key.

- **Integrity** — confirm the installer matches the published hash:

  ```powershell
  certutil -hashfile KaddoDesktop-Setup.exe SHA256
  ```

  Compare the output with the matching line in `SHA256SUMS`.

- **Authenticity** — if a signature is attached, verify the catalog with
  [minisign](https://jedisct1.github.io/minisign/):

  ```sh
  minisign -Vm SHA256SUMS -p release-signing-key.pub
  ```

> These checks prove the file came from Kaddo and was not altered. They are **separate** from
> Authenticode / SmartScreen (OS trust), which is tracked in WI-127 — see *Install* step 2.

## Open a project

1. On the welcome screen, click **Open existing Kaddo project…** and pick a folder in the Windows
   explorer, or click a **recent project**.
2. The app verifies the folder is a valid Kaddo project (it must contain `.kaddo/config.yml`). If it
   isn't, you get a clear message and can pick another folder.
3. Once validated, Kaddo Desktop starts a local, loopback-only backend and shows the Kaddo Admin UI
   for that project. The information matches exactly what `kaddo admin` shows for the same project.

## The top bar

Once a project is open, an in-app top bar appears above Kaddo Admin:

- **Project name** — the open project and its path.
- **Recent** — a menu to switch to a recently opened project.
- **Open…** — pick a different project folder.
- **← Start** — close the project and return to the welcome screen.

## Switching projects / recent projects

- The last opened project and recents are remembered (stored only as the app's local configuration,
  never as project data).
- Opening another project cleanly stops the previous backend first, so data and sessions are never
  mixed between projects.
- If a remembered folder is missing or no longer valid, the app tells you instead of assuming it is
  still available.

## Closing

Close the window normally. The local backend shuts down cleanly (sessions invalidated, server and
SQLite closed) — no background processes are left running.

## Automatic updates

When a build is published through the project's update channel, Kaddo Desktop checks for a newer
version shortly after launch and downloads it in the background; when an update is ready it offers to
restart (**Restart now** / **Later**). If a build has no update channel configured, the app simply
never finds an update — you can always reinstall the latest from the
[Releases page](https://github.com/Kaddo-kdd/kaddo/releases).

## What it does NOT do (v1 scope)

- No Git operations (pull/push/commit), no publishing PRs.
- No multi-user collaboration and no remote server.
- It never creates or modifies your project's source code; opening/closing a project never runs Git.
- Audit features that require external tools (e.g. Docker) are not run by Desktop; their availability
  is reported, nothing is installed.
- Guided initialization of a non-Kaddo folder is out of scope for v1 (you open existing projects).
- No macOS/Linux builds yet.

## Troubleshooting

| Symptom | What to do |
|---|---|
| SmartScreen blocks the installer | An unsigned build is flagged; *More info → Run anyway* if you trust the source. |
| "not an initialized Kaddo project" | Pick a folder with `.kaddo/config.yml`, or initialize it first with the Kaddo CLI. |
| A recent project won't open | The folder may have moved/been deleted; pick it again from the explorer. |
| The window is blank | The backend may be starting; the app waits until it's ready before showing content — wait a moment and reopen. |
| Uninstall leaves a folder | Uninstall via *Settings → Apps*; Squirrel may leave `%LOCALAPPDATA%\KaddoDesktop` — you can delete it manually. |

## Uninstall

Use *Settings → Apps → Kaddo Desktop → Uninstall* on Windows. Your project folders and their data
are independent of the install location and are not removed.

## Security

Kaddo Desktop follows Electron's security best practices: `contextIsolation: true`,
`nodeIntegration: false`, a sandboxed renderer, a restrictive CSP, IPC validation (including the
sender), loopback-only access, and it preserves Kaddo Admin's auth + CSRF. It is never exposed as a
network server, and it keeps the existing restrictions for Git operations and knowledge modification.
