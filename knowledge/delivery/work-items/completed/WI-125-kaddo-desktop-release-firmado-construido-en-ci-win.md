---
type: feature
id: WI-125
title: 'Kaddo Desktop: instalador construido y publicado en CI (Windows, sin firmar)'
status: completed
work_type: feature
knowledge_level: K2
created_at: '2027-01-02'
source:
  type: chat
  imported_at: '2027-01-02'
  source_format: kaddo-frontmatter
  source_hash: 56517cf3585cbb796d279381b82d4574464492ae1ca40752b99b6c941d71c8ec
  inferred: false
generated_by: kaddo-admin
affected_modules:
  - desktop
  - docs
refined_by: work-item-agent
refined_at: '2027-01-02'
code:
  - packages/desktop/package.mjs
  - .github/workflows/desktop-release.yml
  - apps/docs/src/content/docs/desktop.md
  - apps/docs/src/content/docs/es/desktop.md
scope_confidence:
  level: high
  reasons:
    - >-
      Entregado y verificado: el workflow desktop-release.yml corrió en verde en
      el tag desktop-v0.1.0 y publicó el GitHub Release con
      KaddoDesktop-Setup.exe.
    - >-
      Re-encuadrado al subset SIN firma: la firma de código y la
      auto-actualización in-app (AC-02/AC-05 originales, bloqueados por el
      certificado) se movieron a WI-127.
    - >-
      Política pnpm (blockExoticSubdeps) intacta: electron-winstaller se instala
      aislado vía npm + NODE_PATH en el job de CI.
implementation_status: completed
validation_status: passed
implementation_evidence:
  verdict: READY_TO_COMPLETE
  verified_at: '2027-01-02'
  repositories:
    desktop:
      role: implementation
      status: completed
      changed_paths:
        - .github/workflows/desktop-release.yml
        - packages/desktop/package.mjs
      validations:
        - command: desktop-release.yml CI run on tag desktop-v0.1.0
          status: passed
          reason: >-
            run 53241693896 completed success on windows-latest; GitHub Release
            published with KaddoDesktop-Setup.exe + RELEASES + .nupkg
    docs:
      role: implementation
      status: completed
      changed_paths:
        - apps/docs/src/content/docs/desktop.md
        - apps/docs/src/content/docs/es/desktop.md
      validations:
        - command: docs download link (EN+ES)
          status: passed
          reason: >-
            desktop download step links to the repo Releases page and notes the
            desktop-v* namespace
  ac_verifications:
    - criterion: >-
        AC-01: pushing desktop-vX.Y.Z triggers the windows-latest workflow and
        builds the installer
      status: passed
      method: automated
      evidence: >-
        tag desktop-v0.1.0 triggered run 53241693896 on windows-latest;
        installer built
      reference: Actions run 53241693896
    - criterion: >-
        AC-02 (end-to-end): a GitHub Release is created with
        KaddoDesktop-Setup.exe (+RELEASES/.nupkg) attached and downloadable
      status: passed
      method: automated
      evidence: >-
        Release 'Kaddo Desktop desktop-v0.1.0' (not draft) has
        KaddoDesktop-Setup.exe (~167MB), KaddoDesktop-0.1.0-full.nupkg, RELEASES
      reference: releases/tag/desktop-v0.1.0
    - criterion: >-
        AC-03: installer build reproducible in CI without manual steps outside
        the workspace; pnpm policy resolved documented
      status: passed
      method: manual
      evidence: >-
        electron-winstaller@5.4.4 installed isolated via npm + NODE_PATH;
        blockExoticSubdeps untouched
      reference: .github/workflows/desktop-release.yml
    - criterion: >-
        AC-04: desktop versioned independently (desktop-v*); 5 npm packages
        unaffected
      status: passed
      method: manual
      evidence: >-
        desktop-v* namespace separate from v*; package.mjs honors
        KADDO_DESKTOP_VERSION; @kaddo/desktop private
      reference: packages/desktop/package.mjs
    - criterion: 'AC-05: docs (EN+ES) link the installer download to the Releases page'
      status: passed
      method: manual
      evidence: desktop.md EN+ES download step links to repo Releases page
      reference: apps/docs/src/content/docs/desktop.md
  ac_summary:
    total: 5
    passed: 5
    failed: 0
    not_verified: 0
    manual_review: 0
summary: >-
  **Entregado:** un canal de CI (workflow `desktop-release.yml`,
  `windows-latest`, tag `desktop-v*`) construye el instalador de Kaddo Desktop y
  publica un GitHub Release con `KaddoDesktop-Setup.exe` adjunto. El instalador
  es **sin firmar** (SmartScreen advierte). La firma de código y la
  auto-actualización in-app se difieren a WI-127 (bloqueadas por el certificado
  de la organización).
telemetry_work_item_id: 0ab510e1-9794-4d19-a54a-aec51903d1cd
original_snapshot:
  title: >-
    Kaddo Desktop: release firmado construido en CI (Windows) + publicación en
    GitHub Release
  description: >-
    **Problema:** WI-123 entregó la app Kaddo Desktop (Electron) y su
    instalador, pero el `.exe` hoy se construye **localmente**, **sin firmar**,
    y mediante un paso manual (electron-winstaller instalado fuera del workspace
    por la política pnpm `blockExoticSubdeps`). No hay un cana…
  type: feature
  status: draft
ready_at: '2027-01-02'
completed_at: '2027-01-02'
---

# Kaddo Desktop: instalador construido y publicado en CI (Windows, sin firmar)

> **Nota de re-encuadre (refinamiento):** este WI se abrió como "release **firmado** construido en CI".
> Se entregó el canal de CI que **construye y publica** el instalador (sin firma), que era lo que
> desbloqueaba la descarga y el enlace en la documentación. La **firma de código (Authenticode)** y la
> **auto-actualización in-app** —bloqueadas por el certificado de la organización— se movieron a
> **WI-127**. Este WI cubre y cierra el subset entregado.

## Problema y Resultado Esperado

**Problema:** WI-123 entregó la app Kaddo Desktop (Electron) y su instalador, pero el `.exe` se
construía **localmente** y a mano (electron-winstaller instalado fuera del workspace por la política
pnpm `blockExoticSubdeps`). No había canal de release: no se construía en CI ni se publicaba, así que
no existía un `.exe` descargable que enlazar desde la documentación.

**Resultado Esperado:** Al pushear un tag propio del desktop (`desktop-vX.Y.Z`), un workflow de CI en
un runner **Windows** construye el instalador y publica un **GitHub Release** con
`KaddoDesktop-Setup.exe` (y `RELEASES`/`.nupkg`) adjuntos, de forma reproducible y sin pasos manuales
fuera del workspace. La documentación enlaza a esa descarga.

## Comportamiento actual vs objetivo

- **Actual (antes):** `.exe` solo construible localmente, a mano; sin release; nada que descargar.
- **Objetivo (entregado):** `desktop-v*` → build en `windows-latest` → Release con `KaddoDesktop-Setup.exe`.

## Alcance Técnico (entregado)

### Versionado independiente del cascarón
- `packages/desktop` permanece `private: true` y versionado de forma **independiente** (tag `desktop-v*`),
  sin afectar el `3.x` compartido de los 5 paquetes npm. `package.mjs` honra `KADDO_DESKTOP_VERSION`
  (seteado por el workflow desde el tag); en local mantiene el fallback por época.
- Namespace de tag **propio** `desktop-v*`, separado de `v*` (que dispara `release.yml` en ubuntu y
  publica `@kaddo/cli` + `@kaddo/mcp` a npm). No colisionan.

### Workflow de CI (Windows)
- `.github/workflows/desktop-release.yml` con `runs-on: windows-latest`, disparado por `desktop-v*`:
  build del workspace → `packages/desktop` (`build.mjs` + `package.mjs`) → instalador
  (`installer/make-installer.mjs`) → crear GitHub Release y subir el `.exe` (+ `RELEASES`/`.nupkg`).
- `permissions: contents: write` para crear el Release.

### Política de supply-chain (pnpm) en CI
- `electron-winstaller` (fijado `5.4.4`) se instala **aislado** con npm y se resuelve vía `NODE_PATH`,
  fuera del workspace guardado por la política. **No se debilita** `blockExoticSubdeps`.

### Documentación
- `apps/docs/.../desktop.md` (EN+ES): el paso de descarga enlaza a la página de Releases y aclara el
  namespace `desktop-v*`.

## Criterios de Aceptación

- **AC-01:** Pushear `desktop-vX.Y.Z` dispara el workflow en `windows-latest` y produce el instalador.
- **AC-02 (end-to-end):** Se crea un GitHub Release para el tag con `KaddoDesktop-Setup.exe`
  (+ `RELEASES`/`.nupkg`) adjuntos y descargables.
- **AC-03:** El build del instalador es reproducible en CI sin pasos manuales fuera del workspace, con
  la política pnpm resuelta de forma documentada (electron-winstaller aislado + `NODE_PATH`).
- **AC-04:** `desktop` versionado de forma independiente (`desktop-v*`); los 5 paquetes npm no se
  ven afectados.
- **AC-05:** La documentación (EN+ES) enlaza la descarga del instalador a la página de Releases.

## Validación (cómo probar)

1. Pushear `desktop-v0.1.0` → el workflow `desktop-release.yml` corre en `windows-latest`.
2. El run termina en verde; se crea el Release `Kaddo Desktop desktop-v0.1.0`.
3. El Release tiene adjunto `KaddoDesktop-Setup.exe` (+ `RELEASES`/`.nupkg`) descargable.
4. La doc de desktop (EN+ES) enlaza a la página de Releases.

## Definition of Done

- Workflow de CI en verde y reproducible; Release publicado con el `.exe` descargable.
- Política de supply-chain intacta (documentada).
- Versionado independiente del desktop.
- Documentación enlazando la descarga.

## Fuera de Alcance (→ WI-127)

- **Firma de código (Authenticode)** del instalador con el certificado de la organización.
- **Auto-actualización in-app** conectada al canal de releases publicado.
- Builds macOS/Linux; notarización; publicación en Chocolatey/winget.
- Cambios funcionales en la app Desktop (cubiertos por WI-123).

## Relación

- Continúa **WI-123** (entregó la app) y pertenece a la iniciativa **INI-005**.
- La firma + auto-update (AC-02/AC-05 originales) se difieren a **WI-127**.
- Primer release producido por este canal: `desktop-v0.1.0`.

## Learning

### Qué se entregó
Canal de CI que **construye y publica** el instalador de Kaddo Desktop sin intervención manual:
workflow `.github/workflows/desktop-release.yml` (runner `windows-latest`, disparado por tags
`desktop-v*`) que construye el workspace, empaqueta la app Electron, arma el instalador y crea un
GitHub Release con `KaddoDesktop-Setup.exe` (+ `RELEASES`/`.nupkg`) adjuntos. Verificado end-to-end:
el tag `desktop-v0.1.0` disparó el run 53241693896 (success) y publicó el Release
"Kaddo Desktop desktop-v0.1.0" con el `.exe` (~167 MB) descargable. La doc (EN+ES) enlaza esa descarga.

### Decisión de re-encuadre
El WI se abrió como "release **firmado** construido en CI". Se entregó el subset **sin firma**, que era
lo que desbloqueaba la descarga y el enlace en la documentación (valor inmediato). La **firma de código
(Authenticode)** y la **auto-actualización in-app** quedaron bloqueadas por el certificado de la
organización y se movieron a **WI-127**, en vez de dejar WI-125 abierto indefinidamente. El instalador
se presenta explícitamente como **sin firmar** (SmartScreen advierte) en las notas del Release y en la
documentación; nunca como firmado.

### Decisiones técnicas que funcionaron
- **Política de supply-chain intacta:** `electron-winstaller` (fijado `5.4.4`) se instala **aislado**
  con `npm` en un directorio fuera del workspace y se resuelve vía `NODE_PATH`. Así el job de CI no
  debilita `blockExoticSubdeps` (que rechaza el subdep git `@electron/node-gyp`). Replica el patrón
  del build local documentado.
- **Namespace de tag propio `desktop-v*`:** separado de `v*` (que dispara `release.yml` en ubuntu y
  publica los paquetes npm). No colisionan; el desktop se versiona de forma independiente.
- **Versión desde el tag:** `packages/desktop/package.mjs` honra `KADDO_DESKTOP_VERSION` (seteada por
  el workflow a partir del tag), con fallback por época para builds locales.

### Ajuste de datos del proyecto
Se registró **`desktop`** como módulo en `.kaddo/modules.yml` (`packages/desktop`, Electron). Antes
no existía como módulo mapeado, lo que bloqueaba la verificación del ciclo de vida de cualquier WI de
desktop. WI-123 ya lo referenciaba en `affected_modules` sin registrarlo; ahora queda formalizado.

### Qué queda (WI-127)
Firma Authenticode del instalador (con el certificado `.pfx` + contraseña como secrets del repo) y
auto-actualización in-app apuntando al canal de releases publicado. Bloqueado por el certificado de la
organización.
