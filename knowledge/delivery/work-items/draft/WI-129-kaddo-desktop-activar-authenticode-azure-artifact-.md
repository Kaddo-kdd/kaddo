---
type: chore
id: WI-129
title: >-
  Kaddo Desktop: activar Authenticode (Azure Artifact Signing) para quitar
  SmartScreen
status: draft
work_type: chore
knowledge_level: K1
created_at: '2027-01-02'
source:
  type: chat
  imported_at: '2027-01-02'
  source_format: markdown
  source_hash: cd97e9c8351eb55c9a6a6a24224d923a9b6e58de88a666463dce3c7d3806bfa9
  inferred: false
generated_by: kaddo-admin
affected_modules: []
summary: >-
  **Problema:** WI-127 cableó la firma Authenticode del instalador de Kaddo
  Desktop vía Azure Artifact Signing (antes "Trusted Signing"), condicional y
  fail-closed, pero está inactiva. Sin Authenticode, Windows SmartScreen muestra
  el aviso de "editor desconocido" en la primera i…
telemetry_work_item_id: b4698b20-ae1a-40db-a0d0-8b262f3bf523
original_snapshot:
  title: >-
    Kaddo Desktop: activar Authenticode (Azure Artifact Signing) para quitar
    SmartScreen
  description: >-
    **Problema:** WI-127 cableó la firma Authenticode del instalador de Kaddo
    Desktop vía Azure Artifact Signing (antes "Trusted Signing"), condicional y
    fail-closed, pero está inactiva. Sin Authenticode, Windows SmartScreen
    muestra el aviso de "editor desconocido" en la primera i…
---

# Kaddo Desktop: activar Authenticode (Azure Artifact Signing) para quitar SmartScreen

## Problema y Resultado Esperado

**Problema:** WI-127 cableó la firma Authenticode del instalador de Kaddo Desktop vía Azure Artifact
Signing (antes "Trusted Signing"), condicional y fail-closed, pero está inactiva. Sin Authenticode,
Windows SmartScreen muestra el aviso de "editor desconocido" en la primera instalación. Activarla tiene
un **costo mensual** y requiere un alta con validación de identidad de la organización, por lo que se
**difiere** respecto a minisign + auto-update (WI-128), que son gratis.

**Resultado Esperado:** El instalador (`KaddoDesktop-Setup.exe`) y el `.exe` de la app quedan firmados
con Authenticode, verificables con `signtool verify`, y arrancan en una VM limpia **sin** el diálogo de
SmartScreen.

## Decisión de costo (confirmada ene-2027)

- **Azure Artifact Signing — plan Basic: ~US$9.99/mes** (5,000 firmas/mes; US$0.005 por firma extra).
  Plan Premium US$99.99/mes (100,000 firmas). Para Kaddo Desktop, **Basic sobra** (se firman ~2 binarios
  por release).
- **Elegibilidad:** solo organizaciones con identidad verificable en **EE. UU., Canadá, UE o Reino
  Unido**; el alta incluye validación de identidad de la organización (puede tardar días).
- Mientras no se active: el instalador se publica **sin firmar** (con `SHA256SUMS` + minisign de WI-128)
  y SmartScreen advierte; nunca se presenta como firmado.

## Alcance (provisión humana + validación)

- Crear cuenta de **Azure Artifact Signing** + *certificate profile* (validación de identidad de la org).
- Crear un **service principal** y asignarle el rol **Certificate Profile Signer** sobre el profile.
- Secrets del repo (o Environment): `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_CLIENT_SECRET`,
  `AZURE_TS_ENDPOINT` (p. ej. `https://eus.codesigning.azure.net/`), `AZURE_TS_ACCOUNT`, `AZURE_TS_PROFILE`.
- **Confirmar y fijar** la versión/nombre vigente de la GitHub Action (Microsoft renombró el repo a
  `Azure/artifact-signing-action`); actualizar el workflow si el nombre/inputs cambiaron.
- Lanzar un tag `desktop-v*` y verificar la firma.

## Criterios de Aceptación

- **AC-01:** En un release `desktop-v*` real, `signtool verify /pa KaddoDesktop-Setup.exe` (y el `.exe` de
  la app) pasa, con firmante = la organización y marca de tiempo RFC-3161 presente.
- **AC-02:** En una VM limpia sin reputación previa, el instalador arranca **sin** el diálogo de
  SmartScreen (a lo sumo el prompt estándar de UAC).
- **AC-03:** Si el secret de Azure falta, el paso se salta (instalador sin firmar, nunca presentado como
  firmado); si está y la firma falla, el job falla (comportamiento fail-closed ya cableado por WI-127).
- **AC-04:** Documentación (EN+ES) actualizada para reflejar el estado firmado (sin aviso de SmartScreen).

## Dependencias

- Infraestructura de firma Authenticode entregada en **WI-127** (pasos `azure/trusted-signing-action` en
  el job `build`, condicionales a `AZURE_CLIENT_ID`).
- Decisión de negocio: aprobar el costo (~US$10/mes) y disponer de una entidad en región elegible.
- VM limpia de Windows para el smoke de SmartScreen.

## Fuera de Alcance

- minisign y auto-update (se activan y validan en **WI-128**).
- Cambios de infraestructura del workflow (entregados en WI-127), salvo fijar la versión/nombre de la
  action si Microsoft la cambió.
- Builds macOS/Linux; notarización; winget/Chocolatey.

## Relación

- Se **difiere de WI-128**: es el tercer feature (Capa B Authenticode) separado por tener costo y un alta
  con lead time. Pertenece a la iniciativa **INI-005** y continúa la infraestructura de **WI-127**.
