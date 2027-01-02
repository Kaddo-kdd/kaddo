---
type: feature
id: WI-127
title: 'Kaddo Desktop: firma de código (Authenticode) + auto-actualización in-app'
status: draft
work_type: feature
knowledge_level: K2
created_at: '2027-01-02'
source:
  type: chat
  imported_at: '2027-01-02'
  source_format: markdown
  source_hash: b90387b05e2b28450550b9635afa92fd09d75a666f3792f7ee5d33edad37dddb
  inferred: false
generated_by: kaddo-admin
affected_modules: []
summary: >-
  **Problema:** WI-125 entregó el canal de CI que construye y publica el
  instalador de Kaddo Desktop en un GitHub Release (tag `desktop-v*`), pero el
  instalador se publica **sin firmar** y la auto-actualización in-app
  (`updater.js`) aún no apunta al canal de releases publicado.…
telemetry_work_item_id: d77cbf79-bb2a-4918-aea1-7aa8eee11591
original_snapshot:
  title: 'Kaddo Desktop: firma de código (Authenticode) + auto-actualización in-app'
  description: >-
    **Problema:** WI-125 entregó el canal de CI que construye y publica el
    instalador de Kaddo Desktop en un GitHub Release (tag `desktop-v*`), pero el
    instalador se publica **sin firmar** y la auto-actualización in-app
    (`updater.js`) aún no apunta al canal de releases publicado.…
---

# Kaddo Desktop: firma de código (Authenticode) + auto-actualización in-app

## Problema y Resultado Esperado

**Problema:** WI-125 entregó el canal de CI que construye y publica el instalador de Kaddo Desktop en
un GitHub Release (tag `desktop-v*`), pero el instalador se publica **sin firmar** y la
auto-actualización in-app (`updater.js`) aún no apunta al canal de releases publicado. Sin firma,
Windows SmartScreen advierte en el primer arranque, lo que degrada la confianza para usuarios no
técnicos; sin auto-update conectado, no hay actualización automática sobre instalaciones previas.

**Resultado Esperado:** El instalador publicado por el workflow `desktop-release.yml` queda **firmado**
con Authenticode usando el certificado de código de la organización, y la app instalada se
**auto-actualiza** desde el canal de releases publicado (GitHub Releases `RELEASES`).

## Alcance Técnico

### Firma de código (opción B — CON certificado)
- Consumir el certificado desde **secrets** del repo (p. ej. `WINDOWS_CERT_PFX_BASE64` +
  `WINDOWS_CERT_PASSWORD`); el workflow materializa el `.pfx` en el runner Windows.
- Conectar la firma a `electron-winstaller` (`windowsSign` / `signWithParams`) en
  `packages/desktop/installer/make-installer.mjs` (hoy explícitamente sin firmar por diseño).
- No presentar nunca el instalador como firmado si la firma falla o falta el secret (fallar el job).

### Auto-actualización conectada al canal
- Apuntar el feed de `updater.js` (hoy `build/update-feed.txt` / `KADDO_DESKTOP_UPDATE_URL`) al canal de
  releases publicado, en vez de una ruta local. Verificar un upgrade sobre una instalación previa.

### Documentación
- Actualizar la doc del sitio (`apps/docs/.../desktop.md` EN+ES) y la guía del paquete
  (`packages/desktop/docs/user-guide.*`): instalador **firmado** y auto-actualización; retirar las
  líneas "sin firmar" / "sin auto-actualizaciones".

## Criterios de Aceptación

- **AC-01:** El instalador publicado queda firmado con Authenticode usando el certificado de la
  organización (verificable con `signtool verify` / propiedades del archivo).
- **AC-02:** Si falta el secret del certificado o la firma falla, el job falla y no se publica un
  instalador presentado como firmado.
- **AC-03:** La auto-actualización in-app apunta al canal publicado y actualiza una instalación previa.
- **AC-04:** Documentación (EN+ES) actualizada: firma y auto-actualización.

## Dependencias y Decisiones Requeridas

- **Certificado de firma de la organización** (bloqueante): `.pfx` + contraseña como secrets. ¿EV u OV?
  (afecta la reputación/SmartScreen inmediata).
- ¿El canal `RELEASES` de auto-update se hospeda en GitHub Releases o en otro origen?
- ¿Se firma también el `.exe` de la app (no solo el Setup)?

## Fuera de Alcance

- El build y la publicación del instalador (entregado en WI-125).
- Builds macOS/Linux; notarización; publicación en Chocolatey/winget.

## Relación

- Continúa **WI-125** (canal de release del desktop, entregado sin firma) y pertenece a la iniciativa
  **INI-005**. Completa AC-02/AC-05 originales de WI-125 (firma + auto-update), diferidos por el
  certificado.
