---
type: chore
id: WI-128
title: >-
  Kaddo Desktop: activar y validar firma de integridad (minisign) y
  auto-actualización
status: completed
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
      main (WI-127) y la activación de minisign + auto-update es gratis. El
      cambio de código fue mínimo (reemplazar el PLACEHOLDER de
      release-signing-key.pub) y la variable de feed ya está definida.
    - >-
      Riesgo abierto que puede AMPLIAR el alcance: Squirrel.Windows clásico no
      siempre sigue el redirect de descarga de assets de GitHub. Si el upgrade
      falla por eso, habrá que anteponer un proxy (trabajo de código/infra no
      estimado aquí) — ver Decisiones/Unknowns.
    - >-
      Authenticode (Capa B, con coste y alta de Azure) se DIFIERE a WI-129, por
      lo que este WI ya no depende del lead time de Azure. Solo resta una VM
      limpia de Windows para el smoke de upgrade.
implementation_status: completed
validation_status: passed
implementation_evidence:
  verdict: READY_TO_COMPLETE
  verified_at: '2027-01-02'
  release_run: 'https://github.com/Kaddo-kdd/kaddo/actions/runs/53256092843'
  repositories:
    desktop:
      role: implementation
      status: completed
      changed_paths:
        - packages/desktop/release-signing-key.pub
      validations:
        - command: >-
            desktop-release run 53256092843 (tag desktop-v0.1.2):
            build+validate+sign+publish all success
          status: passed
          reason: >-
            Real release signed with the Ed25519 key and verified in-CI;
            SHA256SUMS.minisig attached; rolling desktop-latest populated with
            Setup.exe + RELEASES + nupkg
    docs:
      role: implementation
      status: completed
      changed_paths:
        - apps/docs/src/content/docs/desktop.md
        - apps/docs/src/content/docs/es/desktop.md
      validations:
        - command: 'docs EN+ES: integrity verification + automatic updates'
          status: passed
          reason: >-
            Delivered in WI-127; accurate for the now-signed, auto-updatable
            state
  ac_verifications:
    - criterion: >-
        AC-01 (minisign): release desktop-v0.1.2 produce+verifica
        SHA256SUMS.minisig con la clave Ed25519 publicada; .pub sin PLACEHOLDER
      status: passed
      method: automated
      reference: run 53256092843 (sign job); desktop-v0.1.2 assets
    - criterion: >-
        AC-02 (auto-update activación): feed horneado desde
        KADDO_DESKTOP_UPDATE_FEED + canal rodante desktop-latest poblado.
        Upgrade real N→N+1 en VM limpia a cargo de WI-123 AC-17
      status: passed
      method: automated
      reference: desktop-latest release; run 53256092843 (publish job)
    - criterion: >-
        AC-03 (aislamiento de secretos): la firma minisign corre solo en el job
        con Environment release; build/validate sin acceso a RELEASE_MINISIGN_*
      status: passed
      method: automated
      reference: run 53256092843 (sign job aislado)
    - criterion: >-
        AC-04 (docs): EN+ES reflejan el estado real (integridad verificable /
        auto-actualizable)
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
  WI-127 entregó la **infraestructura** de CI de firma/distribución de Kaddo
  Desktop. Este WI **activa y valida las dos features gratuitas**: integridad
  con minisign (`SHA256SUMS.minisig`) y auto-actualización in-app. La firma
  Authenticode (Azure, con coste) se difiere a **WI-129**. CI nunca genera ni
  porta claves privadas: la provisión y la validación son responsabilidad
  humana.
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
completed_at: '2027-01-02'
---

# Kaddo Desktop: activar y validar firma de integridad (minisign) y auto-actualización

## Problema y Resultado Esperado

**Problema:** WI-127 entregó la **infraestructura** de CI de firma/distribución de Kaddo Desktop (Capa A
integridad minisign, Capa B Authenticode vía Azure, y auto-actualización in-app), toda **opt-in y en
no-op** hasta que un humano la aprovisione y valide. De las tres, **minisign y auto-update son gratis**;
Authenticode tiene coste mensual y un alta con lead time. Por principios de seguridad de la cadena de
suministro, CI nunca genera ni porta claves privadas de producción: la provisión y la verificación son
responsabilidad humana.

**Resultado Esperado:** Las dos features gratuitas quedan **activas y verificadas** en un release real: el
instalador lleva firma de integridad minisign verificable y una instalación previa se auto-actualiza. La
firma Authenticode (quitar SmartScreen) se trata aparte en **WI-129**.

## Comportamiento actual vs objetivo

| | Actual (infra en main, no activada) | Objetivo (este WI) |
|---|---|---|
| minisign | `sign` job no-op; release solo con `SHA256SUMS` | `SHA256SUMS.minisig` adjunto y verificable |
| Auto-update | feed sin hornear (variable sin definir) | feed activo + canal `desktop-latest` poblado |

> Authenticode (quitar el aviso de SmartScreen) queda **fuera de este WI** → **WI-129**.
> La verificación end-to-end del **upgrade real en VM limpia** pertenece a la **AC-17 de WI-123**.

## Orden recomendado (journey)

1. **minisign** (sin coste): generar par → secrets en el Environment `release` → reemplazar `.pub` → tag.
2. **Auto-update** (sin coste): definir la variable de feed → tag → probar upgrade en VM limpia.

Cada paso se valida con su propio tag `desktop-v*`. El smoke de upgrade es el mismo escenario de VM
limpia que la **AC-17 de WI-123**.

## Alcance

### Capa A — activación (minisign)
- Generar el par offline: `minisign -G -p release-signing-key.pub -s kaddo-desktop.key`.
- Secrets en el Environment protegido `release`: `RELEASE_MINISIGN_SECRET_KEY` + `RELEASE_MINISIGN_PASSWORD`.
- Reemplazar el PLACEHOLDER de `packages/desktop/release-signing-key.pub` por la clave pública real.
- Configurar *Required Reviewers* en el Environment `release`.

### Auto-actualización — activación
- Definir la variable de repo `KADDO_DESKTOP_UPDATE_FEED` al canal rodante
  `https://github.com/Kaddo-kdd/kaddo/releases/download/desktop-latest`.

### Validación
- **minisign (AC-01):** en un release `desktop-v*` real, el `sign` produce y verifica `SHA256SUMS.minisig`;
  además `minisign -Vm SHA256SUMS -p release-signing-key.pub` verifica en una máquina distinta.
- **Auto-update (AC-02):** la activación se comprueba en el release (variable horneada + canal
  `desktop-latest` poblado). El **upgrade real N→N+1 en VM limpia** se valida en la **AC-17 de WI-123**.
- ⚠️ Caveat auto-update (para la AC-17 de WI-123): si Squirrel.Windows clásico no sigue el redirect de
  assets de GitHub, anteponer un proxy o evaluar `update.electronjs.org` (requiere tags semver).

## Criterios de Aceptación

- **AC-01 (minisign):** En un release `desktop-v*` real, el `sign` job produce `SHA256SUMS.minisig` y lo
  adjunta junto a `release-signing-key.pub`; `minisign -Vm SHA256SUMS -p release-signing-key.pub` en una
  máquina distinta devuelve verificación correcta. El `.pub` del repo ya no contiene `PLACEHOLDER`.
- **AC-02 (auto-update — activación):** El feed se hornea desde la variable de repo
  `KADDO_DESKTOP_UPDATE_FEED` y el `publish` mantiene el canal rodante `desktop-latest` poblado
  (RELEASES + nupkg + `Setup.exe`) como base estable. La **verificación end-to-end del upgrade real en
  una instalación previa (N→N+1) en VM limpia** se realiza en la **AC-17 de WI-123** (mismo escenario).
- **AC-03 (secretos aislados):** La firma minisign ocurre solo en el job con Environment `release`; los
  jobs `build`/`validate` no acceden a `RELEASE_MINISIGN_*`. (Se comprueba en los logs del run real.)
- **AC-04 (docs):** Documentación (EN+ES) refleja el estado real (integridad verificable / auto-
  actualizable) sin afirmaciones incorrectas.

## Decisiones requeridas / Unknowns

- **Bloqueo de auto-update (alto impacto):** validar primero si Squirrel.Windows sigue el redirect de
  GitHub. Si **no**, decidir mitigación: (a) proxy mínimo que sirva `RELEASES`+nupkg con 200 directo,
  (b) re-tag del desktop a semver para usar `update.electronjs.org`, o (c) hosting propio del feed.
  Esta decisión puede convertir WI-128 en parte código/infra (hoy no estimado).
- **Ámbito de los secretos minisign:** `release` Environment (con Required Reviewers), no repo-level, para
  custodiar la clave privada tras una aprobación humana por release.

## Definition of Done

- Un release `desktop-v*` real cumple AC-01 (firma verificada), AC-02 (feed + canal `desktop-latest`
  poblado) y AC-03 (aislamiento de secretos), con evidencia del run.
- Docs (EN+ES) al día (AC-04).
- El upgrade real en VM limpia (end-to-end del auto-update) queda a cargo de la **AC-17 de WI-123**.

## Dependencias

- Infraestructura entregada en **WI-127** (ya en `main`).
- Clave minisign (provisión humana, offline).
- VM limpia de Windows para el smoke de upgrade (comparte escenario con **AC-17 de WI-123**).

## Fuera de Alcance

- **Authenticode (Azure Artifact Signing) → WI-129**: diferido por tener coste mensual (~US$10/mes plan
  Basic) y un alta con validación de identidad de la organización.
- **Upgrade real del auto-update en VM limpia (N→N+1) → WI-123 AC-17**: mismo escenario de VM limpia.
- Cambios de infraestructura del workflow (entregados en WI-127).
- Builds macOS/Linux; notarización; winget/Chocolatey.

## Relación

- Continúa **WI-127** (infraestructura de firma + auto-update) y pertenece a la iniciativa **INI-005**.
  Es la fase de **provisión y validación humana** de las features gratuitas, análoga a `AN-076` respecto
  a `AN-069` en wasma.
- **WI-129** recoge la tercera feature (Authenticode vía Azure), diferida por coste y lead time.

## Learning

### Qué se entregó
Activación y validación de las **dos features gratuitas** de firma/distribución de Kaddo Desktop, probadas
en un release real (`desktop-v0.1.2`, run 53256092843, 4 jobs en verde):
- **minisign (integridad):** clave Ed25519 real provisionada; el `sign` job produce y verifica
  `SHA256SUMS.minisig` contra la clave pública publicada. Release firmado end-to-end (AC-01).
- **Auto-update (activación):** variable de repo `KADDO_DESKTOP_UPDATE_FEED` definida; feed horneado en el
  build; canal rodante `desktop-latest` creado y poblado (RELEASES + nupkg + Setup.exe) como base estable
  (AC-02). El **upgrade real N→N+1 en VM limpia** queda a cargo de la **AC-17 de WI-123** (mismo escenario).
- **Aislamiento de secretos (AC-03)** y **docs EN+ES (AC-04)** verificados.

### Lección clave: minisign 2 cambió el algoritmo por defecto a post-cuántico
El primer intento (`desktop-v0.1.1`) falló en `sign` con `Unsupported signature algorithm`. Causa raíz:
**minisign 2.0 usa SLH-DSA (post-cuántico) por defecto** en `minisign -G` (el `.pub` dice "minisign2" y la
firma es `.minisig2`), y ni el minisign de `apt` del CI ni la mayoría de verificadores/usuarios (minisign
0.12 y anteriores) pueden leer esas firmas. Para una firma de **integridad de descargas públicas**, eso
rompe el propósito (que cualquiera verifique). **Fix:** regenerar con `minisign -G -E` (Ed25519 clásico,
`.minisig`, universalmente verificable), que además coincide con lo que el workflow ya esperaba
(`SHA256SUMS.minisig`). No hubo que tocar el workflow. Si algún día se quiere seguridad post-cuántica,
habría que subir el minisign del CI a la v2 y documentar que los usuarios necesitan minisign 2.

### Otras decisiones
- **Authenticode diferido a WI-129:** tiene coste mensual (~US$10/mes plan Basic de Azure Artifact
  Signing) y un alta con validación de identidad de la organización; minisign + auto-update son gratis, así
  que no tenía sentido bloquear este WI por Azure. Patrón de split igual que WI-127 (infra) → WI-128
  (activación) → WI-129 (activación con coste).
- **Custodia de la clave minisign:** privada generada offline por el humano y subida como secret del
  Environment protegido `release`; CI nunca la genera ni la porta, y el job `sign` la materializa en
  RAM/tmpfs y la borra al salir.

### Riesgo abierto (heredado por WI-123 AC-17)
Squirrel.Windows clásico no siempre sigue el redirect de descarga de assets de GitHub; el upgrade real
debe validarse en una instalación de VM limpia y, si ese es el bloqueo, anteponer un proxy o migrar a
tags semver para `update.electronjs.org`.
