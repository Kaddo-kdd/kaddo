---
type: chore
id: WI-128
title: >-
  Kaddo Desktop: activar y validar firma (minisign + Authenticode) y
  auto-actualización
status: ready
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
affected_modules:
  - desktop
  - docs
refined_by: work-item-agent
refined_at: '2027-01-02'
priority: P2
code:
  - packages/desktop/release-signing-key.pub
  - apps/docs/src/content/docs/desktop.md
  - apps/docs/src/content/docs/es/desktop.md
scope_confidence:
  level: medium
  reasons:
    - >-
      Mayormente OPERATIVO (provisión humana): la infraestructura ya está en
      main (WI-127). El cambio de código esperado es mínimo: reemplazar el
      PLACEHOLDER de release-signing-key.pub y, si hiciera falta, ajustar la doc
      al estado firmado.
    - >-
      Riesgo abierto que puede AMPLIAR el alcance: Squirrel.Windows clásico no
      siempre sigue el redirect de descarga de assets de GitHub. Si el upgrade
      falla por eso, habrá que anteponer un proxy (trabajo de código/infra no
      estimado aquí) — ver Decisiones/Unknowns.
    - >-
      Dependencias externas con lead time: alta de Azure Trusted Signing con
      validación de identidad de la organización; una VM limpia de Windows.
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
ready_at: '2027-01-02'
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

## Comportamiento actual vs objetivo

| | Actual (infra en main, no activada) | Objetivo (este WI) |
|---|---|---|
| minisign | `sign` job no-op; release solo con `SHA256SUMS` | `SHA256SUMS.minisig` adjunto y verificable |
| Authenticode | pasos de firma saltados; SmartScreen advierte | `Setup.exe` firmado; sin aviso de SmartScreen |
| Auto-update | feed sin hornear (variable sin definir) | upgrade real de una instalación previa |

## Orden recomendado (journey)

1. **minisign** (sin coste, desbloquea ya): generar par → secrets → reemplazar `.pub` → tag de prueba.
2. **Auto-update** (sin coste): definir la variable de feed → segundo tag → probar upgrade en VM.
3. **Authenticode** (requiere alta de Azure con lead time): cuenta + SP + secrets → tag → verificar firma.

Cada paso es independiente y se valida con su propio tag `desktop-v*`; no hay que esperar a los tres
para empezar. El smoke de upgrade (paso 2) es el mismo escenario de VM limpia que la **AC-17 de WI-123**.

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

- **AC-01 (minisign):** En un release `desktop-v*` real, el `sign` job produce `SHA256SUMS.minisig` y lo
  adjunta junto a `release-signing-key.pub`; `minisign -Vm SHA256SUMS -p release-signing-key.pub` en una
  máquina distinta devuelve verificación correcta. El `.pub` del repo ya no contiene `PLACEHOLDER`.
- **AC-02 (Authenticode):** `signtool verify /pa KaddoDesktop-Setup.exe` (y del `.exe` de la app) pasa,
  con firmante = la organización y marca de tiempo presente; en una VM limpia sin reputación previa, el
  instalador arranca **sin** el diálogo de SmartScreen (o solo el prompt estándar de UAC).
- **AC-03 (auto-update):** Partiendo de una versión instalada N, al publicar N+1 la app detecta,
  descarga y ofrece reiniciar; tras reiniciar, `app.getVersion()` (y Agregar/quitar programas) muestra
  N+1. Evidencia: logs `[autoUpdate]` + captura del diálogo "Update ready".
- **AC-04 (secretos aislados):** La firma minisign ocurre solo en el job con Environment `release`; los
  jobs `build`/`validate` no acceden a `RELEASE_MINISIGN_*`. (Se comprueba en los logs del run real.)
- **AC-05 (docs):** Documentación (EN+ES) refleja el estado real (firmado / auto-actualizable) sin
  afirmaciones incorrectas de "sin firmar" cuando ya se firma.

## Decisiones requeridas / Unknowns

- **Bloqueo de auto-update (alto impacto):** validar primero si Squirrel.Windows sigue el redirect de
  GitHub. Si **no**, decidir mitigación: (a) proxy mínimo que sirva `RELEASES`+nupkg con 200 directo,
  (b) re-tag del desktop a semver para usar `update.electronjs.org`, o (c) hosting propio del feed.
  Esta decisión puede convertir WI-128 en parte código/infra (hoy no estimado).
- **Tipo de certificado Azure:** Trusted Signing estándar (reputación SmartScreen inmediata vía la CA de
  Microsoft) — confirmar que no se requiere EV aparte.
- **Región/endpoint Azure:** fijar `AZURE_TS_ENDPOINT` a la región de la cuenta (p. ej. `eus`).
- **Ámbito de los secretos:** ¿`release` Environment (con Required Reviewers) o repo-level? minisign →
  Environment; Azure puede ir a Environment para gated o repo-level para firmar en cada tag.

## Definition of Done

- Un release `desktop-v*` real cumple AC-01, AC-02 y AC-03 verificados en una VM limpia, con evidencia.
- Docs (EN+ES) al día (AC-05). Si el auto-update requirió mitigación, su decisión queda registrada.

## Dependencias

- Infraestructura entregada en **WI-127** (ya en `main`).
- Cuenta Azure Trusted Signing (con validación de identidad de la organización) y clave minisign
  (provisión humana).
- VM limpia de Windows para el smoke de upgrade (comparte escenario con **AC-17 de WI-123**).

## Fuera de Alcance

- Cambios de infraestructura del workflow (entregados en WI-127).
- Builds macOS/Linux; notarización; winget/Chocolatey.

## Relación

- Continúa **WI-127** (infraestructura de firma + auto-update) y pertenece a la iniciativa **INI-005**.
  Es la fase de **provisión y validación humana**, análoga a `AN-076` respecto a `AN-069` en wasma.
