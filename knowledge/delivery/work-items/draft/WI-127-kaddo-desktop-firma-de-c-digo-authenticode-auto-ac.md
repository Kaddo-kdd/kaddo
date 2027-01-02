---
type: feature
id: WI-127
title: 'Kaddo Desktop: firma del instalador (integridad minisign + Authenticode) + auto-actualización'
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
affected_modules:
  - desktop
  - docs
summary: >-
  WI-125 publica el instalador de Kaddo Desktop, pero sin ninguna firma. Este WI
  añade dos capas complementarias: **(A) integridad** con minisign (catálogo
  `SHA256SUMS` firmado, estilo del pipeline de wasma) y **(B) Authenticode** para
  quitar el aviso de SmartScreen, más conectar la **auto-actualización in-app**.
  La **infraestructura de ambas capas** queda cableada (Capa A: validación con
  clave efímera + firma minisign fail-closed; Capa B: Azure Trusted Signing en el
  job de build, condicional y fail-closed), sin generar ni portar claves privadas
  en CI. Queda pendiente que un humano aprovisione la clave minisign, la cuenta de
  Azure Trusted Signing y el feed de auto-update.
telemetry_work_item_id: d77cbf79-bb2a-4918-aea1-7aa8eee11591
original_snapshot:
  title: 'Kaddo Desktop: firma de código (Authenticode) + auto-actualización in-app'
  description: >-
    **Problema:** WI-125 entregó el canal de CI que construye y publica el
    instalador de Kaddo Desktop en un GitHub Release (tag `desktop-v*`), pero el
    instalador se publica **sin firmar** y la auto-actualización in-app
    (`updater.js`) aún no apunta al canal de releases publicado.…
---

# Kaddo Desktop: firma del instalador (integridad minisign + Authenticode) + auto-actualización

## Problema y Resultado Esperado

**Problema:** WI-125 entregó el canal de CI que construye y publica el instalador de Kaddo Desktop en
un GitHub Release (tag `desktop-v*`), pero el instalador se publica **sin ninguna firma** y la
auto-actualización in-app (`updater.js`) aún no apunta al canal de releases publicado. Sin firma de
integridad, un usuario no puede verificar que el `.exe` viene de Kaddo y no fue alterado; sin
Authenticode, Windows SmartScreen advierte en el primer arranque; sin auto-update conectado, no hay
actualización automática sobre instalaciones previas.

**Resultado Esperado:** El release del desktop incluye **(A)** un catálogo `SHA256SUMS` firmado con
minisign (integridad/autenticidad verificable), **(B)** el instalador firmado con Authenticode (sin
aviso de SmartScreen), y la app se **auto-actualiza** desde el canal publicado.

## Dos capas de firma (no confundir)

| | Capa A — Integridad (minisign) | Capa B — Authenticode |
|---|---|---|
| Qué prueba | El `.exe` viene de Kaddo y no fue alterado | Windows confía en el `.exe` |
| Quita SmartScreen | No | **Sí** |
| Requiere certificado de CA (de pago) | No (par de claves autogenerado) | Sí |
| Automatizable sin esperar | **Sí** | No (depende del certificado) |

El modelo de la Capa A replica el pipeline de firma de **wasma** (`AN-069`): catálogo `SHA256SUMS`,
firma minisign del catálogo, segregación de jobs y custodia de la clave fuera de CI.

## Progreso

### ✅ Entregado en esta iteración — Capa A (infraestructura)
Mismo criterio que wasma `AN-069` (infra sin claves reales) vs `AN-076` (provisión humana):
- `.github/workflows/desktop-release.yml` refactorizado a 4 jobs segregados: `build` (windows, sin
  secrets) → `validate` (ubuntu, `SHA256SUMS` + firma minisign **efímera**, sin secrets) → `sign`
  (ubuntu, Environment protegido `release`, firma oficial **fail-closed**, secretos aislados, clave en
  RAM/`tmpfs` + `shred`) → `publish` (adjunta instalador + `SHA256SUMS` + firma + clave pública).
- `packages/desktop/release-signing-key.pub` como **PLACEHOLDER** auditable.
- Doc (EN+ES): sección "Verifica tu descarga" con `certutil` y `minisign -Vm`.
- Hasta que se aprovisione la clave, el `sign` job es no-op y el release sigue publicando el instalador
  + `SHA256SUMS` (sin romper el canal de WI-125).

### ⏳ Pendiente de provisión humana — Capa A (activación)
1. Generar el par offline: `minisign -G -p release-signing-key.pub -s kaddo-desktop.key`.
2. Secrets en el Environment `release`: `RELEASE_MINISIGN_SECRET_KEY` (clave privada) +
   `RELEASE_MINISIGN_PASSWORD` (passphrase).
3. Reemplazar el PLACEHOLDER de `release-signing-key.pub` por la clave pública real.
4. Configurar *Required Reviewers* en el Environment `release`.

### ✅ Entregado en esta iteración — Capa B (infraestructura, Azure Trusted Signing)
**Decisión tomada:** firma en la nube con **Azure Trusted Signing** (la clave vive en el HSM de Azure
y nunca toca el runner; CI-friendly y reputación SmartScreen inmediata). Descartado el `.pfx` heredado:
desde jun-2023 las CAs ya no emiten `.pfx` exportable para certificados nuevos.
- En `.github/workflows/desktop-release.yml`, job `build` (windows): dos pasos con
  `azure/trusted-signing-action` que firman **el `.exe` de la app antes de empaquetar** (para que el
  nupkg/auto-update lleve binario firmado) y **el `Setup.exe` después**, con timestamp RFC-3161.
- Condicional y **fail-closed**: los pasos se saltan hasta que exista `AZURE_CLIENT_ID`
  (`if: env.AZURE_CLIENT_ID != ''`); si la firma está configurada y falla, el job falla. Sin provisión,
  el instalador sigue publicándose sin firmar (SmartScreen advierte; nunca se presenta como firmado).
- La clave queda en el HSM de Azure → no se reaplica el aislamiento de job del minisign (no hay clave
  privada que mantener fuera del host de build); CI solo porta un service principal con rol
  *Certificate Profile Signer*.

### ⏳ Pendiente de provisión humana — Capa B (activación)
1. Crear cuenta de **Trusted Signing** + *certificate profile* en Azure (validación de identidad de la
   organización; ~US$10/mes).
2. Crear un **service principal** y asignarle el rol **Certificate Profile Signer** sobre el profile.
3. Secrets del repo (o Environment): `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_CLIENT_SECRET`, y
   `AZURE_TS_ENDPOINT` (p. ej. `https://eus.codesigning.azure.net/`), `AZURE_TS_ACCOUNT`,
   `AZURE_TS_PROFILE`.
4. **Confirmar la versión/nombre de la action** al aprovisionar: Microsoft renombró el repo a
   `Azure/artifact-signing-action`; fijar la release vigente.
- Verificar tras un tag: `signtool verify /pa KaddoDesktop-Setup.exe` / `Get-AuthenticodeSignature`.

### ✅ Entregado en esta iteración — Auto-actualización (infraestructura, opt-in)
`updater.js` ya resolvía un feed (env `KADDO_DESKTOP_UPDATE_URL` → `build/update-feed.txt` → vacío=off)
y llama a `autoUpdater.setFeedURL` + `checkForUpdates`; `package.mjs` hornea `update-feed.txt` desde
`KADDO_DESKTOP_UPDATE_FEED`. Esta iteración lo conecta al canal publicado:
- El job `build` hornea el feed desde la **variable de repo** `KADDO_DESKTOP_UPDATE_FEED` (opt-in;
  sin ella, sin auto-update — comportamiento actual intacto).
- El job `publish` mantiene un **release rodante `desktop-latest`** cuyos assets se refrescan al build
  más reciente, dando una base de feed **estable** (GitHub no tiene un "último release" fiable aquí
  porque el repo mezcla tags `v*` de librerías con `desktop-v*`). Valor recomendado de la variable:
  `https://github.com/Kaddo-kdd/kaddo/releases/download/desktop-latest`.
- Doc (EN+ES): sección "Actualizaciones automáticas".

### ⏳ Pendiente — Auto-actualización (activación + validación)
- Definir la variable de repo `KADDO_DESKTOP_UPDATE_FEED` al valor del canal rodante.
- **Validar un upgrade real** sobre una instalación previa (AC-04). ⚠️ Caveat conocido: Squirrel.Windows
  clásico no siempre sigue el redirect de descarga de assets de GitHub; si ese es el bloqueo, anteponer
  un pequeño proxy o `update.electronjs.org` (que exige tags semver — los nuestros son `desktop-v*`).

## Criterios de Aceptación

- **AC-01 (Capa A — infra):** El workflow genera y verifica `SHA256SUMS`, valida la firma con una clave
  efímera sin secretos, y segrega la firma oficial en un job aislado fail-closed. ✅ (esta iteración)
- **AC-02 (Capa A — activación):** Con la clave aprovisionada, el release adjunta `SHA256SUMS.minisig`
  verificable con la clave pública publicada; si la clave falta, no se presenta firma; si está pero
  falla/verifica mal, el job falla.
- **AC-03 (Capa B):** El instalador queda firmado con Authenticode (verificable con `signtool verify`);
  si el secret falta el paso se salta (instalador sin firmar, nunca presentado como firmado) y si la
  firma falla el job falla. ✅ infra (Azure Trusted Signing cableada; activación pendiente de provisión).
- **AC-04 (Auto-update):** La auto-actualización in-app apunta al canal publicado y actualiza una
  instalación previa. ✅ infra (feed opt-in + canal rodante `desktop-latest`); falta activar la variable
  y validar el upgrade en una instalación real.
- **AC-05 (Docs):** Documentación (EN+ES) actualizada con verificación de integridad, firma y
  auto-actualización. ✅ parcial (verificación de integridad entregada).

## Fuera de Alcance

- El build y la publicación del instalador (entregado en WI-125).
- Builds macOS/Linux; notarización; publicación en Chocolatey/winget.
- Generación/custodia de claves privadas o certificados de producción en CI (responsabilidad humana).

## Relación

- Continúa **WI-125** (canal de release del desktop, entregado sin firma) y pertenece a la iniciativa
  **INI-005**. Completa AC-02/AC-05 originales de WI-125 (firma + auto-update), diferidos por el
  certificado. Modelo de la Capa A basado en **wasma `AN-069`**.
