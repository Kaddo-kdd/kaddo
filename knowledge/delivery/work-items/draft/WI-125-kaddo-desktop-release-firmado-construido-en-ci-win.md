---
type: feature
id: WI-125
title: >-
  Kaddo Desktop: release firmado construido en CI (Windows) + publicación en
  GitHub Release
status: draft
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
affected_modules: []
summary: >-
  **Problema:** WI-123 entregó la app Kaddo Desktop (Electron) y su instalador,
  pero el `.exe` hoy se construye **localmente**, **sin firmar**, y mediante un
  paso manual (electron-winstaller instalado fuera del workspace por la política
  pnpm `blockExoticSubdeps`). No hay un cana…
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
---

# Kaddo Desktop: release firmado construido en CI (Windows) + publicación en GitHub Release

## Problema y Resultado Esperado

**Problema:** WI-123 entregó la app Kaddo Desktop (Electron) y su instalador, pero el `.exe` hoy se
construye **localmente**, **sin firmar**, y mediante un paso manual (electron-winstaller instalado
fuera del workspace por la política pnpm `blockExoticSubdeps`). No hay un canal de release: no se
construye en CI, no se firma con certificado, no se publica automáticamente, y la auto-actualización
in-app (`updater.js`) apunta a un feed local en vez de a un canal de distribución real. Esto bloquea
una distribución confiable y reproducible para usuarios no técnicos (SmartScreen advierte por falta
de firma).

**Resultado Esperado:** Al pushear un tag propio del desktop (p. ej. `desktop-v0.1.0`), un workflow de
CI en un runner **Windows** construye el instalador, lo **firma** con el certificado de código de la
organización, y publica un **GitHub Release** con el `KaddoDesktop-Setup.exe` (y los artefactos
`RELEASES`/`.nupkg`) adjuntos. La auto-actualización in-app consume ese canal. El proceso es
reproducible en CI sin pasos manuales fuera del workspace.

## Alcance Técnico

### Versionado independiente del cascarón
- `packages/desktop/package.json` lleva su **propia** versión (el cascarón), independiente del
  `3.x` compartido de los 5 paquetes npm. El contenido (Kaddo Admin empaquetado) mantiene su versión
  `3.x`. `desktop` permanece `private: true` (no se publica en npm).
- Namespace de tag **propio**: `desktop-v*` — separado de `v*` (que hoy dispara `release.yml` en
  ubuntu y publica `@kaddo/cli` + `@kaddo/mcp` a npm, sin construir el `.exe`). No colisionar con él.

### Workflow de CI (Windows)
- Nuevo workflow en `.github/workflows/` con `runs-on: windows-latest`, disparado por tags
  `desktop-v*`: build de `admin-dist` → `packages/desktop` (`build.mjs` + `package.mjs`) → instalador
  (`installer/make-installer.mjs`) → firma → crear GitHub Release y subir el `.exe`.
- `permissions: contents: write` para crear el Release.

### Firma de código (decisión: CON certificado — opción B)
- Consumir el certificado de la organización desde **secrets** del repo (p. ej.
  `WINDOWS_CERT_PFX_BASE64` + `WINDOWS_CERT_PASSWORD`); el workflow materializa el `.pfx` en el runner.
- Conectar la firma a `electron-winstaller` (`windowsSign` / `signWithParams`) en `make-installer.mjs`.
  Hoy está explícitamente **sin firmar por diseño**; este WI lo cambia.
- No presentar nunca el instalador como firmado si la firma falla o falta el secret.

### Política de supply-chain (pnpm) en CI
- Resolver que `electron-winstaller` funcione en CI sin el workaround `NODE_PATH` fuera del workspace:
  decidir entre (a) allowlistear el subdep bloqueado (`@electron/node-gyp`) en la política
  `blockExoticSubdeps`, o (b) instalar electron-winstaller de forma aislada en el job de CI fuera de
  la política. **No debilitar la política global de seguridad sin aprobación humana explícita.**

### Auto-actualización conectada al canal
- Apuntar el feed de `updater.js` (hoy `build/update-feed.txt` / `KADDO_DESKTOP_UPDATE_URL`) al canal
  de releases publicado (GitHub Releases `RELEASES`), en vez de una ruta local. Verificar un upgrade
  sobre una instalación previa.

### Documentación
- Actualizar la página del sitio de docs (`apps/docs/.../desktop.md` EN+ES): descarga desde Releases,
  nota de instalador **firmado**.
- Actualizar la guía del paquete (`packages/desktop/docs/user-guide.*`): ajustar las líneas de
  "sin firmar" y "sin auto-actualizaciones" (que quedaron desfasadas).

## Criterios de Aceptación

- **AC-01:** Pushear `desktop-vX.Y.Z` dispara el workflow en `windows-latest` y produce el instalador.
- **AC-02:** El instalador queda firmado con Authenticode usando el certificado de la organización.
- **AC-03:** Se crea un GitHub Release para el tag con `KaddoDesktop-Setup.exe` (+ `RELEASES`/`.nupkg`)
  adjuntos.
- **AC-04:** El build del instalador es reproducible en CI sin pasos manuales fuera del workspace
  (política pnpm resuelta de forma documentada).
- **AC-05:** La auto-actualización in-app apunta al canal publicado y actualiza una instalación previa.
- **AC-06:** `desktop` versionado de forma independiente; los 5 paquetes npm no se ven afectados.
- **AC-07:** Documentación actualizada (EN+ES) reflejando firma, descarga desde Releases y
  auto-actualización.

## Dependencias y Decisiones Requeridas

- **Certificado de firma de código de la organización** (bloqueante) — formato `.pfx` + contraseña,
  provisto como secrets del repo. ¿EV u OV? (afecta la reputación/SmartScreen).
- Decisión sobre la política pnpm (`blockExoticSubdeps`): allowlist vs instalación aislada en CI.
- Runner Windows (GitHub-hosted `windows-latest` es suficiente).

## Preguntas Abiertas

- ¿Certificado EV (mejor reputación inmediata en SmartScreen) u OV?
- ¿El canal `RELEASES` de auto-update se hospeda en GitHub Releases o en otro origen?
- ¿Convención final de nombre de tag/release del desktop (`desktop-v*`)?
- ¿Se firma también el `.exe` de la app (no solo el Setup)?

## Fuera de Alcance

- Builds macOS/Linux; notarización; publicación en Chocolatey/winget.
- Arreglo del build del sitio de docs (`astro build` falla por `nanoid/non-secure` sin export
  `default`, pre-existente y global) — **issue separado**, no parte de este WI.
- Cambios funcionales en la app Desktop (cubiertos por WI-123).

## Relación

- Implementa la §4.8 (workflow de distribución) y contribuye a AC-13/AC-17 (reproducibilidad en CI)
  de **WI-123**. Pertenece a la iniciativa **INI-005**.
