---
type: chore
id: WI-128
title: >-
  Kaddo Desktop: activar y validar firma (minisign + Authenticode) y
  auto-actualización
status: draft
work_type: chore
knowledge_level: K1
created_at: '2027-01-02'
source:
  type: chat
  imported_at: '2027-01-02'
  source_format: markdown
  source_hash: 572ea4fff7c7d3a1f7eae13f6228092509a4f2dffe80518a5caa935c90b6001f
  inferred: false
generated_by: kaddo-admin
affected_modules: []
summary: >-
  **Problema:** WI-127 entregó la **infraestructura** de CI de tres features de
  firma/distribución de Kaddo Desktop (Capa A integridad minisign, Capa B
  Authenticode vía Azure Trusted Signing, y auto-actualización in-app), pero
  todas están **opt-in y en no-op** hasta que un human…
telemetry_work_item_id: 89375f6f-dd53-4e8b-950c-3aed4a040fcd
original_snapshot:
  title: >-
    Kaddo Desktop: activar y validar firma (minisign + Authenticode) y
    auto-actualización
  description: >-
    **Problema:** WI-127 entregó la **infraestructura** de CI de tres features
    de firma/distribución de Kaddo Desktop (Capa A integridad minisign, Capa B
    Authenticode vía Azure Trusted Signing, y auto-actualización in-app), pero
    todas están **opt-in y en no-op** hasta que un human…
---

# Kaddo Desktop: activar y validar firma (minisign + Authenticode) y auto-actualización

## Problema y Resultado Esperado

**Problema:** WI-127 entregó la **infraestructura** de CI de tres features de firma/distribución de Kaddo
Desktop (Capa A integridad minisign, Capa B Authenticode vía Azure Trusted Signing, y auto-actualización
in-app), pero todas están **opt-in y en no-op** hasta que un humano aprovisione claves/credenciales y se
valide en una instalación real. Por principios de seguridad de la cadena de suministro, CI nunca genera
ni porta claves privadas de producción: la provisión y la verificación son responsabilidad humana.

**Resultado Esperado:** Las tres features quedan **activas y verificadas** en un release real: el
instalador lleva firma minisign y Authenticode válidas, y una instalación previa se auto-actualiza.

## Alcance

### Capa A — activación (minisign)
- Generar el par offline: `minisign -G -p release-signing-key.pub -s kaddo-desktop.key`.
- Secrets en el Environment protegido `release`: `RELEASE_MINISIGN_SECRET_KEY` + `RELEASE_MINISIGN_PASSWORD`.
- Reemplazar el PLACEHOLDER de `packages/desktop/release-signing-key.pub` por la clave pública real.
- Configurar *Required Reviewers* en el Environment `release`.

### Capa B — activación (Azure Trusted Signing)
- Crear cuenta de Trusted Signing + *certificate profile* (validación de identidad de la organización).
- Service principal con rol **Certificate Profile Signer**.
- Secrets: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TS_ENDPOINT`,
  `AZURE_TS_ACCOUNT`, `AZURE_TS_PROFILE`.
- Confirmar y fijar la versión/nombre vigente de la action (`Azure/artifact-signing-action`).

### Auto-actualización — activación
- Definir la variable de repo `KADDO_DESKTOP_UPDATE_FEED` al canal rodante
  `https://github.com/Kaddo-kdd/kaddo/releases/download/desktop-latest`.

### Validación (tag `desktop-v*` real + VM limpia)
- `signtool verify /pa KaddoDesktop-Setup.exe` / `Get-AuthenticodeSignature` → firmado, con timestamp.
- `minisign -Vm SHA256SUMS -p release-signing-key.pub` → verifica.
- Upgrade real de una instalación previa a la nueva versión (solapa con AC-17 de WI-123, VM limpia).
- ⚠️ Caveat auto-update: si Squirrel.Windows clásico no sigue el redirect de assets de GitHub, anteponer
  un proxy o evaluar `update.electronjs.org` (requiere tags semver).

## Criterios de Aceptación

- **AC-01:** Un release `desktop-v*` real adjunta `SHA256SUMS.minisig` verificable con la clave pública.
- **AC-02:** El instalador queda firmado con Authenticode (verificable) y sin aviso de SmartScreen.
- **AC-03:** Una instalación previa se auto-actualiza a la nueva versión sobre el canal publicado.
- **AC-04:** Documentación (EN+ES) actualizada al estado firmado/auto-actualizable.

## Dependencias

- Infraestructura entregada en **WI-127** (ya en `main`).
- Certificado/cuenta Azure y clave minisign (provisión humana).
- VM limpia de Windows para el smoke de upgrade (comparte contexto con AC-17 de WI-123).

## Fuera de Alcance

- Cambios de infraestructura del workflow (entregados en WI-127).
- Builds macOS/Linux; notarización; winget/Chocolatey.

## Relación

- Continúa **WI-127** (infraestructura de firma + auto-update) y pertenece a la iniciativa **INI-005**.
  Es la fase de **provisión y validación humana**, análoga a `AN-076` respecto a `AN-069` en wasma.
