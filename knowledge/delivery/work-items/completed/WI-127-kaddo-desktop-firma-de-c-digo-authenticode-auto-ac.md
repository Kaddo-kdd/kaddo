---
type: feature
id: WI-127
title: >-
  Kaddo Desktop: firma del instalador (integridad minisign + Authenticode) +
  auto-actualización
status: completed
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
refined_by: work-item-agent
refined_at: '2027-01-02'
code:
  - .github/workflows/desktop-release.yml
  - packages/desktop/installer/make-installer.mjs
  - packages/desktop/release-signing-key.pub
  - packages/desktop/package.mjs
  - apps/docs/src/content/docs/desktop.md
  - apps/docs/src/content/docs/es/desktop.md
scope_confidence:
  level: high
  reasons:
    - >-
      Entregado: la infraestructura de CI de las tres features (Capa A minisign,
      Capa B Authenticode/Azure, auto-update) está en main (PRs #43/#44/#45),
      toda opt-in y fail-closed, sin generar ni portar claves privadas en CI.
    - >-
      Re-encuadrado a ENTREGA DE INFRAESTRUCTURA (modelo wasma AN-069): la
      activación (claves, cuenta Azure, variable de feed) y la validación en una
      instalación real se trasladan a WI-128 (análogo a AN-076).
    - >-
      No validado end-to-end por diseño: requiere provisión humana y una VM
      limpia; ese smoke de upgrade solapa con la AC-17 de WI-123.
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
        - packages/desktop/installer/make-installer.mjs
        - packages/desktop/release-signing-key.pub
        - packages/desktop/package.mjs
      validations:
        - command: >-
            desktop-release.yml: segregated jobs with Layer A/B signing +
            auto-update feed
          status: passed
          reason: >-
            PRs #43 (b1ba0a9), #44 (24e32b9), #45 (d30c5e1) merged to main; YAML
            validated; build/validate/sign/publish jobs with conditional,
            fail-closed signing and the rolling desktop-latest channel
    docs:
      role: implementation
      status: completed
      changed_paths:
        - apps/docs/src/content/docs/desktop.md
        - apps/docs/src/content/docs/es/desktop.md
      validations:
        - command: 'docs EN+ES: Verify your download + Automatic updates'
          status: passed
          reason: >-
            integrity verification (certutil/minisign), SmartScreen/signing
            status and automatic-updates sections added
  ac_verifications:
    - criterion: >-
        AC-01 (Capa A infra): SHA256SUMS + dry-run minisign efímero sin secretos
        + firma oficial aislada fail-closed con clave en RAM
      status: passed
      method: automated
      reference: .github/workflows/desktop-release.yml (PR
    - criterion: >-
        AC-02 (Capa B infra): Authenticode vía Azure Trusted Signing (app .exe +
        Setup.exe), condicional y fail-closed; clave en el HSM de Azure
      status: passed
      method: automated
      reference: .github/workflows/desktop-release.yml (PR
    - criterion: >-
        AC-03 (auto-update infra): feed opt-in desde variable de repo + canal
        rodante desktop-latest como base estable
      status: passed
      method: automated
      reference: .github/workflows/desktop-release.yml (PR
    - criterion: >-
        AC-04 (docs): EN+ES con verificación de integridad, estado de firma y
        actualizaciones automáticas
      status: passed
      method: manual
      reference: apps/docs/src/content/docs/desktop.md
  ac_summary:
    total: 4
    passed: 4
    failed: 0
    not_verified: 0
    manual_review: 0
summary: >-
  WI-125 publica el instalador de Kaddo Desktop, pero sin ninguna firma. Este WI
  añade dos capas complementarias: **(A) integridad** con minisign (catálogo
  `SHA256SUMS` firmado, estilo del pipeline de wasma) y **(B) Authenticode**
  para quitar el aviso de SmartScreen, más conectar la **auto-actualización
  in-app**. La **infraestructura de ambas capas** queda cableada (Capa A:
  validación con clave efímera + firma minisign fail-closed; Capa B: Azure
  Trusted Signing en el job de build, condicional y fail-closed), sin generar ni
  portar claves privadas en CI. Queda pendiente que un humano aprovisione la
  clave minisign, la cuenta de Azure Trusted Signing y el feed de auto-update.
telemetry_work_item_id: d77cbf79-bb2a-4918-aea1-7aa8eee11591
original_snapshot:
  title: 'Kaddo Desktop: firma de código (Authenticode) + auto-actualización in-app'
  description: >-
    **Problema:** WI-125 entregó el canal de CI que construye y publica el
    instalador de Kaddo Desktop en un GitHub Release (tag `desktop-v*`), pero el
    instalador se publica **sin firmar** y la auto-actualización in-app
    (`updater.js`) aún no apunta al canal de releases publicado.…
ready_at: '2027-01-02'
completed_at: '2027-01-02'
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

## Criterios de Aceptación (alcance: INFRAESTRUCTURA de CI)

> Este WI se cierra como **entrega de infraestructura** (modelo wasma `AN-069`). La **activación**
> (claves, cuenta Azure, variable de feed) y la **validación en instalación real** son **WI-128**
> (análogo a `AN-076`). CI nunca genera ni porta claves privadas de producción — por diseño.

- **AC-01 (Capa A — infra):** El workflow genera y verifica `SHA256SUMS`, valida la firma con una clave
  efímera sin secretos, y segrega la firma minisign oficial en un job aislado, fail-closed, con la clave
  en RAM/`tmpfs`. Sin clave aprovisionada el release sigue publicando instalador + `SHA256SUMS`.
- **AC-02 (Capa B — infra):** El job `build` firma con Authenticode vía Azure Trusted Signing (app `.exe`
  antes de empaquetar + `Setup.exe` después), condicional a `AZURE_CLIENT_ID` y fail-closed; la clave
  vive en el HSM de Azure, nunca en el runner. Sin provisión, el instalador se publica sin firmar y
  nunca se presenta como firmado.
- **AC-03 (Auto-update — infra):** El feed se hornea desde la variable de repo `KADDO_DESKTOP_UPDATE_FEED`
  (opt-in) y el `publish` mantiene el canal rodante `desktop-latest` como base estable. Sin la variable,
  sin auto-update (comportamiento actual intacto).
- **AC-04 (Docs):** Documentación (EN+ES) con verificación de integridad (`certutil`/`minisign`),
  estado de firma (SmartScreen) y actualizaciones automáticas.

## Fuera de Alcance

- **Activación y validación** de las tres features (→ **WI-128**): provisión de claves minisign, cuenta
  Azure Trusted Signing, variable de feed, y smoke de upgrade en VM limpia.
- El build y la publicación del instalador (entregado en WI-125).
- Builds macOS/Linux; notarización; publicación en Chocolatey/winget.
- Generación/custodia de claves privadas o certificados de producción en CI (responsabilidad humana).

## Relación

- Continúa **WI-125** (canal de release del desktop, entregado sin firma) y pertenece a la iniciativa
  **INI-005**. Modelo de la Capa A basado en **wasma `AN-069`**.
- Su fase de **activación y validación humana** es **WI-128** (análoga a `AN-076` respecto a `AN-069`).

## Learning

### Qué se entregó
La **infraestructura de CI** de tres features de firma/distribución de Kaddo Desktop, toda en `main`,
opt-in y fail-closed:
- **Capa A — integridad (minisign):** `desktop-release.yml` refactorizado a 4 jobs segregados
  (build → validate → sign → publish) que generan `SHA256SUMS`, lo validan con clave minisign efímera
  sin secretos, y firman oficialmente en un job aislado (Environment `release`, clave en RAM/`tmpfs`,
  fail-closed). Modelo tomado de wasma `AN-069`. (PR #43)
- **Capa B — Authenticode (Azure Trusted Signing):** dos pasos `azure/trusted-signing-action` en el job
  build firman el `.exe` de la app (antes de empaquetar) y el `Setup.exe` (después); la clave vive en el
  HSM de Azure y nunca toca el runner. (PR #44)
- **Auto-update:** el feed se hornea desde la variable de repo `KADDO_DESKTOP_UPDATE_FEED` y el
  `publish` mantiene un release rodante `desktop-latest` como base de feed estable. (PR #45)
- Doc EN+ES: "Verifica tu descarga" + "Actualizaciones automáticas".

### Decisión de encuadre (AN-069 vs AN-076)
Se cierra WI-127 como **entrega de infraestructura**: todo está cableado pero **no activado** (claves,
cuenta Azure, variable de feed) ni validado en instalación real, porque por seguridad de la cadena de
suministro **CI nunca genera ni porta claves privadas de producción** y la validación necesita una VM
limpia. Esa activación + validación se trasladó a **WI-128** (análogo a `AN-076` respecto a `AN-069` en
wasma), que además solapa con la AC-17 pendiente de WI-123.

### Decisiones técnicas clave
- **Todo opt-in y fail-closed:** cada feature se salta si falta su secreto/variable, así que el canal
  sin firmar de WI-125 sigue intacto; si la firma está configurada y falla, el job falla (nunca se
  presenta un instalador como firmado cuando no lo está).
- **Custodia de claves según el mecanismo:** la clave minisign es un secreto reutilizable → aislada en
  un job con Environment protegido y materializada en RAM. La de Azure vive en su HSM → no requiere ese
  aislamiento, por eso la Capa B corre en el job build (CI solo porta un service principal con rol
  *Certificate Profile Signer*).
- **Feed de auto-update:** GitHub no ofrece un "último release" fiable porque el repo mezcla tags `v*`
  (librerías) con `desktop-v*`; se resolvió con un release rodante `desktop-latest` (`--latest=false`)
  como base estable, en vez de `update.electronjs.org` (que exige tags semver).

### Riesgo abierto (para WI-128)
Squirrel.Windows clásico no siempre sigue el redirect de descarga de assets de GitHub; el auto-update
debe validarse en una instalación real y, si ese es el bloqueo, anteponer un proxy.
