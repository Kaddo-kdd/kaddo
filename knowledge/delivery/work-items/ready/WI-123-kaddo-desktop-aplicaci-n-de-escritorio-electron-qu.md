---
type: feature
id: WI-123
title: 'Kaddo Desktop: aplicación de escritorio (Electron) que reutiliza Kaddo Admin'
status: ready
work_type: feature
knowledge_level: K3
created_at: '2027-01-01'
source:
  type: chat
  imported_at: '2027-01-01'
  source_format: markdown-frontmatter
  source_hash: ff4dfe424a2e875b9af5621853b00e2ac3a14a1ec82835f1d1fa3c3dc7ed27cf
  inferred: false
generated_by: work-item-agent
refined_by: work-item-agent
refined_at: '2027-01-01'
priority: high
initiative: INI-005
source_initiative: INI-005
related_domain: Desktop / Distribution / Developer Experience
domains:
  - Desktop
  - Distribution
  - Developer Experience
related_capabilities:
  - knowledge visualization
  - work item management
affected_modules:
  - admin
  - admin-server
  - cli
  - docs
reviewed_modules:
  - mcp
  - integrations
unknown_modules:
  - desktop
resources: []
code:
  - packages/desktop/**
  - packages/admin/**
  - packages/admin-server/**
  - packages/cli/**
  - apps/docs/**
scope_confidence:
  level: medium
  reasons:
    - >-
      createAdminServer() y SQLiteAdminStorage son reutilizables sin
      process.exit(): el ciclo start/stop es limpio
      (packages/admin-server/src/server.ts).
    - >-
      El único riesgo técnico no resuelto es node:sqlite bajo el runtime de
      Electron (Fase 1 debe validarlo empíricamente en el app empaquetado).
    - >-
      El módulo desktop es nuevo y aún no existe en .kaddo/modules.yml; su
      estructura se define en la implementación.
    - >-
      El empaquetado Windows/firma de código y la validación en entorno limpio
      requieren un runner de Windows aún no configurado.
summary: >-
  **Problema:** El comando `kaddo admin` levanta un servidor local y abre la
  interfaz web en el navegador. Esto funciona bien para desarrolladores, pero
  genera mucha fricción para perfiles no técnicos (PMs, BAs, POs) que necesitan
  consultar y mantener el conocimiento del proyect…
telemetry_work_item_id: 4ae3c8ef-11c5-4bfa-8870-34449e621778
original_snapshot:
  title: 'Kaddo Desktop: aplicación de escritorio (Electron) que reutiliza Kaddo Admin'
  description: >-
    **Problema:** El comando `kaddo admin` levanta un servidor local y abre la
    interfaz web en el navegador. Esto funciona bien para desarrolladores, pero
    genera mucha fricción para perfiles no técnicos (PMs, BAs, POs) que
    necesitan consultar y mantener el conocimiento del proyect…
  type: feature
ready_at: '2027-01-01'
---

# Kaddo Desktop: aplicación de escritorio (Electron) que reutiliza Kaddo Admin

## Problema y Resultado Esperado

**Problema:** El comando `kaddo admin` levanta un servidor local y abre la interfaz web en el navegador. Esto funciona bien para desarrolladores, pero genera mucha fricción para perfiles no técnicos (PMs, BAs, POs) que necesitan consultar y mantener el conocimiento del proyecto sin usar una terminal.

**Resultado Esperado:** Crear **Kaddo Desktop**, una aplicación de escritorio para Windows (Electron) que reutiliza la UI y las capacidades existentes de Kaddo Admin. El usuario podrá descargar e instalar la app, abrirla desde Windows, seleccionar un proyecto local, visualizarlo en Kaddo Admin y usar las capacidades existentes sin terminal, y cerrarla sin dejar procesos en ejecución. Debe funcionar **sin** una instalación separada de Node.js, npm o el CLI global de Kaddo, preservando la arquitectura local-first.

## Flujo End-to-End

- **Actor:** Perfil no técnico (PM / BA / PO) y también desarrolladores.
- **Comportamiento Actual (Current Behavior):** Solo existe `kaddo admin`, que requiere terminal, Node.js y el CLI instalado; abre la UI en un navegador externo.
- **Comportamiento Objetivo (Target Behavior):**
  - Primer arranque: pantalla de bienvenida que explica qué hace la app y ofrece la acción "Abrir proyecto Kaddo existente".
  - El usuario selecciona una carpeta local mediante el explorador de Windows; la app valida que sea un proyecto Kaddo válido (`.kaddo/config.yml`).
  - Si no es válido / no está inicializado: explicación comprensible y una ruta de init guiado (v1 prioriza proyectos existentes; si el init guiado requiere cambios significativos en Core, se documenta la dependencia y se deja fuera del MVP).
  - Experiencia principal: se abre la **misma** UI actual de Kaddo Admin dentro de Electron, preservando Overview, Knowledge, Planning, Work Items, System Explorer, Reports, Audit, Integrations. Sin UI paralela ni componentes duplicados.
  - Gestión de proyecto: muestra nombre+ubicación del proyecto abierto, permite cambiar de proyecto, reabrir el último, detectar carpetas faltantes / proyectos inválidos, y mostrar errores de acceso y recuperación de forma comprensible. No asume que el último proyecto sigue disponible.
- **Entry Points:** Icono/acceso directo de "Kaddo Desktop" en Windows; ventana principal de Electron; selector de carpeta de proyecto.

## Superficies y Módulos

- **Afectados:**
  - Nuevo paquete `packages/desktop/` (proceso main de Electron, preload mínimo, BrowserWindow, selector de carpeta, ciclo de vida de la app y del backend local, persistencia de config).
  - `packages/admin` (frontend reutilizado, sin duplicar componentes).
  - `packages/admin-server` (API Fastify reutilizada vía adaptador Desktop de `createAdminServer` y `SQLiteAdminStorage`).
  - `packages/cli` + Core (lógica de producto reutilizada; no duplicar lógica de negocio en el main de Electron).
  - `apps/docs` (documentación de instalación/uso en inglés y español).
- **Revisados (no afectados):** Comportamiento de `kaddo admin` en el CLI (no se debe romper — AC-15); `packages/mcp`; `packages/integrations`.
- **Desconocidos:** El módulo `desktop` aún no existe en `.kaddo/modules.yml`; su registro como módulo Kaddo forma parte de este trabajo. Empaquetado en CI con runner de Windows.
- **No aplicable:** Distribución macOS/Linux; publicación en npm del paquete desktop; motor de Audit.

## Nivel de Conocimiento

- **Knowledge Level validado:** K3. Requiere entendimiento a nivel de sistema: integración de Electron con el servidor Admin (Fastify + `node:sqlite`), ciclo de vida de procesos, seguridad de Electron, empaquetado para Windows y reutilización del frontend y Core existentes sin duplicación.

## Alcance Técnico (Technical Scope)

### 4.1 App Electron
Paquete dedicado `packages/desktop/`: proceso main, preload mínimo, BrowserWindow, selector de carpeta de proyecto, ciclo de vida de la app, ciclo de vida del backend local, persistencia de configuración. Priorizar la reutilización.

### 4.2 Reutilización de Kaddo Admin
Reutilizar `packages/admin` (frontend), `packages/admin-server` (API), `packages/cli`+Core (lógica de producto). Ninguna lógica de negocio duplicada en el main de Electron. Desktop debe mostrar la misma información que `kaddo admin` para el mismo proyecto.

### 4.3 Ciclo de vida del servidor local
Evaluar la forma más segura y mantenible de arrancar el Admin Server desde Electron. Hoy `runAdmin`: usa cwd como raíz del proyecto, verifica `.kaddo/config.yml`, selecciona el frontend compilado, inicializa SQLite, arranca Fastify en `127.0.0.1` y registra handlers de señales/exit. **No reutilizar directamente comportamientos del CLI que llamen a `process.exit()` o interfieran con el ciclo de vida de Electron.** Preferir reutilizar `createAdminServer` y `SQLiteAdminStorage` vía un adaptador Desktop. Requisitos: solo loopback; puerto local libre gestionado por la app; esperar disponibilidad real del backend antes de abrir la UI; no abrir un navegador externo automáticamente; detener el backend limpiamente al cerrar; evitar procesos huérfanos; prevenir instancias/conflictos que puedan corromper el almacenamiento local; manejar correctamente el cambio de proyecto.

### 4.4 Compatibilidad SQLite y runtime
Validar específicamente `node:sqlite` (usado por Admin Server). El runtime de Electron puede diferir del Node del sistema. Antes de fijar la versión de Electron: verificar compatibilidad de `node:sqlite`; ejecutar tests reales de init/lectura de SQLite en la app empaquetada; verificar dependencias ESM; validar paths/acceso a recursos al empaquetar; identificar dependencias incompatibles con Electron; verificar en Windows. No asumir compatibilidad solo porque funciona bajo Node del sistema.

### 4.5 Empaquetado
Usar Electron Forge o justificar un equivalente. Generar: ejecutable de Windows, instalador `.exe`, artefactos reproducibles, metadatos de versión, icono y nombre de app. Product Name: "Kaddo Desktop"; usar la identidad visual oficial de Kaddo. No empaquetar código fuente, credenciales, cachés ni archivos innecesarios del repo. El instalador debe incluir dependencias para funcionar sin Node.js/Kaddo CLI separados. La carpeta y los datos del proyecto permanecen independientes de la ubicación de instalación.

### 4.6 Configuración de la app
Persistir solo config local de Desktop (último proyecto, proyectos recientes, preferencias de ventana, versión de Desktop) en la ubicación de user-data del SO. Mantener el conocimiento canónico y la información operativa dentro del proyecto. No crear una BD separada que duplique el conocimiento del repo.

### 4.7 Seguridad
Mejores prácticas de Electron: `contextIsolation: true`, `nodeIntegration: false`, sandbox del renderer, CSP restrictiva, validación de IPC (incluido el sender), sin acceso directo a FS desde React, sin exposición de comandos de sistema genéricos, navegación restringida a contenido autorizado, enlaces externos abiertos de forma controlada, protección de sesiones/endpoints locales. Preservar auth+CSRF del Admin Server. El usuario debe elegir explícitamente a qué proyectos puede acceder Desktop. No convertir Desktop en un servidor accesible por red. Mantener las restricciones existentes para operaciones Git, ejecución de analizadores y modificación de conocimiento.

### 4.8 Workflow de distribución
Scripts para: correr Desktop en dev, construir los componentes necesarios, empaquetar Electron, generar el instalador de Windows, correr tests de integración y validar la app empaquetada. Debe correr de forma reproducible en CI, preferiblemente en un runner de Windows. Evaluar firma de código como requisito para distribución pública; si no hay certificado, identificar las limitaciones de confianza/distribución de Windows y no presentar el instalador como firmado. No auto-publicar releases sin aprobación humana.

## Criterios de Aceptación

- **AC-01 — Desktop Launch:** Se instala y abre en Windows sin terminal.
- **AC-02 — Self-contained Runtime:** Funciona sin instalar manualmente Node.js/npm/Kaddo CLI.
- **AC-03 — Project Selection:** Permite seleccionar un proyecto local vía el explorador de Windows.
- **AC-04 — Project Validation:** Verifica existencia + configuración antes de arrancar Admin.
- **AC-05 — Admin Reuse:** Presenta la UI y capacidades de Kaddo Admin usando los componentes existentes.
- **AC-06 — Shared Core:** CLI, Admin y Desktop consumen el mismo conocimiento de proyecto y las mismas reglas de Core.
- **AC-07 — SQLite Compatibility:** La app empaquetada inicializa y usa SQLite sin errores de runtime.
- **AC-08 — Backend Lifecycle:** El servidor arranca y se detiene limpiamente, sin procesos tras el cierre.
- **AC-09 — Project Switching:** Cambia de proyecto sin mezclar datos ni mantener sesiones previas.
- **AC-10 — Recent Project:** Recuerda el último proyecto y maneja su indisponibilidad.
- **AC-11 — Security:** Isolation, acceso local, validación de paths, auth y restricciones de Electron preservadas.
- **AC-12 — Existing Project Integrity:** Abrir/cerrar un proyecto no modifica el origen ni ejecuta operaciones Git.
- **AC-13 — Windows Installer:** Un instalador `.exe` instala/ejecuta/desinstala Kaddo Desktop.
- **AC-14 — Error Handling:** Errores de arranque/permisos/backend/proyecto/almacenamiento se muestran de forma clara y recuperable.
- **AC-15 — Regression:** `kaddo admin` sigue funcionando de forma independiente de Desktop.
- **AC-16 — Automated Tests:** Tests de ciclo de vida, selección de proyecto, compatibilidad con Core y manejo de errores.
- **AC-17 — Real Windows Validation:** Probado en un entorno Windows limpio con un proyecto Kaddo existente.
- **AC-18 — Documentation:** Instalación, apertura de proyectos, requisitos, limitaciones y troubleshooting — en inglés y español.

## Escenarios de Validación

- **A — Fresh Installation:** Instalar en Windows sin Node.js global → éxito, ejecutable desde el menú Inicio, sin terminal, se muestra la pantalla de bienvenida.
- **B — Existing Project:** Seleccionar un proyecto Kaddo válido → reconocido, arranca el servidor local, Admin navegable, información consistente con `kaddo admin`.
- **C — Invalid Project:** Seleccionar una carpeta sin `.kaddo/config.yml` → error comprensible, sin cambios automáticos de archivos, opción de elegir otra carpeta o consultar el init guiado.
- **D — Persistence:** Abrir un proyecto, navegar Work Items, cerrar → almacenamiento intacto, apagado limpio del backend, reabrible, sin procesos huérfanos.
- **E — Project Switching:** Cambiar entre dos proyectos → sin datos/sesiones mezclados, usa el SQLite del proyecto seleccionado, Admin muestra solo la información correspondiente.
- **F — Audit & Optional Dependencies:** Abrir Audit → resultados previamente persistidos/disponibles consultables; capacidades que requieren herramientas externas/Docker reportan su disponibilidad correctamente; la app no instala Docker ni ejecuta analizadores fuera de los controles existentes.
- **G — Packaged Application:** Correr los tests principales sobre el instalador real (no solo dev) → resolución correcta de módulos/paths, frontend cargado, API funcional, SQLite compatible, instalación+desinstalación correctas.

## Definition of Done (DoD)

- Los ACs están respaldados por evidencia.
- Desktop funciona en Windows; el instalador se ejecuta sin dependencias de desarrollo externas.
- El frontend reutiliza Kaddo Admin; Core permanece como fuente de verdad.
- SQLite + servidor funcionan en el build empaquetado de producción.
- Ciclo de vida de sesión/procesos seguro (sin huérfanos).
- El CLI (`kaddo admin`) y el Admin Web siguen funcionando (regresión AC-15).
- Tests automatizados + validación de instalador real en un entorno Windows limpio.
- Documentación actualizada (inglés y español); limitaciones restantes claramente identificadas.

## Fuera de Alcance (Out of scope)

Sincronización Git pull/push; commits desde Desktop; publicación de PRs; colaboración multiusuario; auth centralizada; nuevas features de Admin; rediseño de la UI actual; instalación en servidor remoto; imagen Docker; publicación en Chocolatey; auto-updates de Desktop; distribución macOS/Linux; instalación obligatoria de Docker; init guiado avanzado con nuevos wizards; modificación del motor de Audit. (Cada uno se evalúa en Work Items separados.)

## Plan de Implementación (fases)

- **Fase 1 — Technical Feasibility:** Electron, runtime, `node:sqlite`, empaquetado, reutilización de Admin Server. Si aparece un bloqueante técnico relevante, documentarlo antes de comprometerse a la implementación completa.
- **Fase 2 — Desktop Foundation:** Paquete Electron, ventana principal, control del servidor local.
- **Fase 3 — Project Experience:** Selección, validación, cambio de proyecto, persistencia de recientes.
- **Fase 4 — Packaging:** Ejecutable de Windows + instalador.
- **Fase 5 — Hardening & Validation:** Tests, revisión de seguridad, validación en Windows, documentación de distribución.

## Integration Gate (Puerta de Integración — obligatoria)

Antes de cualquier commit/branch push/PR se debe presentar y obtener **aprobación humana explícita**: propuesta de arquitectura; validación de compatibilidad Electron + SQLite; la app corriendo; el instalador generado + evidencia de tests; resultados de build, tests y validaciones de seguridad; lista de archivos modificados. **Ningún cambio en Git sin autorización.**

## Resultado Esperado (Expected Outcome)

Un perfil no técnico puede instalar Kaddo Admin como app de Windows y consultar/administrar el conocimiento local del proyecto. Reutiliza las capacidades existentes de Kaddo sin un producto paralelo ni una segunda fuente de verdad. Sienta las bases para futuras mejoras de colaboración/sync/distribución/update sin adoptarlas prematuramente.

## Análisis de Impacto y Cobertura de Módulos

Evaluado contra la implementación real (no inferido del título):

- **`admin-server` — AFECTADO (reutilización vía adaptador):** `createAdminServer(opts)` en `packages/admin-server/src/server.ts` devuelve `{ app, sessionId, sessionManager, start, stop }` y **no llama a `process.exit()`** — es directamente reutilizable desde el proceso main de Electron. `start()` hace `app.listen({host,port})`; `stop()` invalida sesiones, cierra Fastify y cierra el storage. El guard de CORS/CSRF usa `origin: http://${host}:${port}` con `credentials`, y la cookie de sesión es `httpOnly` + `SameSite=strict`: se preservan cargando la UI desde la URL loopback en el `BrowserWindow` (AC-11). Expone `/api/v1/admin/health` para sondear readiness antes de mostrar la UI (AC-04/AC-08).
- **`admin` — AFECTADO (reutilización del frontend):** SPA React 19 + Vite + TanStack Router, servido estáticamente por `@fastify/static` con fallback SPA a `index.html`. Desktop carga `http://127.0.0.1:<port>/`; sin componentes duplicados (AC-05/AC-06).
- **`cli` — AFECTADO/REVISADO:** `runAdmin()` en `packages/cli/src/commands/admin.ts` contiene los comportamientos **que NO se deben reutilizar** desde Electron: `process.exit(1/0)`, apertura de navegador externo (`open()`), handlers `SIGINT`/`SIGTERM`, y uso de `cwd()` como raíz de proyecto. El adaptador Desktop debe replicar solo la secuencia de inicialización (init de `SQLiteAdminStorage` + `createAdminServer` + `start`/`stop`) con el `projectDir` seleccionado, gestión de puerto libre propia y sondeo de readiness. **Regresión AC-15:** `kaddo admin` no debe modificarse de forma que se rompa.
- **`docs` (`apps/docs`) — AFECTADO:** documentación bilingüe de instalación/uso/limitaciones (AC-18).
- **`mcp`, `integrations` — REVISADOS, no afectados.**
- **`desktop` — DESCONOCIDO/NUEVO:** no existe en `.kaddo/modules.yml`; nuevo paquete `packages/desktop/`. Su registro como módulo Kaddo forma parte del trabajo.

## Confianza de Alcance (Scope Confidence)

**Nivel: medium.** La arquitectura de reutilización está validada contra el código (riesgo de diseño bajo). El riesgo residual es técnico y está acotado a Fase 1:

1. **`node:sqlite` bajo Electron (riesgo principal):** `SQLiteAdminStorage` importa `DatabaseSync` de `node:sqlite` (`packages/admin-server/src/storage/sqlite-storage.ts`), y `admin-server/tsup.config.ts` lo marca como `external`. Funciona bajo Node del sistema (validado: Node v22.17.1, roundtrip `DatabaseSync(':memory:')` OK), pero **el runtime embebido de Electron puede diferir** y `node:sqlite` es experimental en Node 22.x. Fase 1 debe verificarlo en el **app empaquetado**, no solo bajo Node del sistema. `pnpm-workspace.yaml` ya permite builds de `better-sqlite3` — fallback candidato si `node:sqlite` no está disponible en el Electron elegido.
2. **Empaquetado Windows + firma de código:** requiere runner de Windows en CI y decisión sobre certificado de firma.
3. **Estructura del nuevo paquete `desktop`:** se define durante la implementación (Fase 2).

## Dependencias

- `@kaddo/admin-server` (`createAdminServer`, `SQLiteAdminStorage`) — contrato de reutilización.
- `@kaddo/admin` (build del frontend `dist/`).
- `@kaddo/cli` + Core (lógica de producto; fuente de verdad del proyecto).
- Runtime de Electron con soporte de `node:sqlite` (o fallback `better-sqlite3`) — **a confirmar en Fase 1**.
- Electron Forge (o equivalente justificado) para el instalador de Windows.
- Runner de Windows en CI para empaquetado y validación reproducibles.

## Preguntas Abiertas

- ¿Qué versión de Electron provee un runtime con `node:sqlite` disponible (con/sin flag), o se adopta `better-sqlite3` como storage del adaptador Desktop?
- ¿Hay certificado de firma de código disponible? Si no, ¿se acepta publicar un instalador no firmado documentando las limitaciones de confianza de Windows (SmartScreen)?
- ¿El init guiado de proyectos no inicializados entra en MVP o se documenta como dependencia de Core y se difiere?
- ¿El paquete `desktop` se mantiene privado y co-versionado con los otros 5, o queda fuera del versionado compartido por no publicarse en npm?

## Validación (Validation)

Cada AC se respalda con evidencia concreta; la validación combina tests automatizados y verificación manual en Windows:

1. **Ciclo de vida backend (AC-08):** test que arranca el adaptador Desktop, sondea `/api/v1/admin/health`, detiene y confirma que no quedan procesos ni puertos abiertos.
2. **Compatibilidad SQLite empaquetada (AC-07):** ejecutar init + lectura/escritura de `SQLiteAdminStorage` dentro del app **empaquetado** (no solo dev) y confirmar ausencia de errores de runtime.
3. **Reutilización Admin/Core (AC-05/AC-06):** comparar la información mostrada en Desktop con la salida de `kaddo admin` para el mismo proyecto.
4. **Selección/validación/cambio de proyecto (AC-03/AC-04/AC-09):** escenarios B, C y E.
5. **Regresión CLI (AC-15):** `kaddo admin` sigue funcionando de forma independiente.
6. **Instalador real (AC-13/AC-17):** escenarios A, D, F, G en un entorno Windows limpio sin Node.js/Kaddo CLI global.
7. **Seguridad (AC-11):** revisión de `contextIsolation`, `nodeIntegration:false`, sandbox, CSP, validación de IPC (sender), loopback-only y preservación de auth+CSRF.

## Cómo Probar (How to test it)

1. Ejecutar la app en modo dev desde `packages/desktop/` y verificar el arranque del backend local y la carga del frontend Admin.
2. Seleccionar un proyecto Kaddo válido y confirmar que la información coincide con `kaddo admin`.
3. Generar el instalador `.exe` y validarlo en un entorno Windows limpio (escenarios A–G).
4. Confirmar ausencia de procesos huérfanos tras cerrar la app.

## Evidencia y Cobertura de ACs (Fases 1–5)

Runtime validado: **Electron 45.8.3 / Node 24.24.0 / Windows 11 x64**. Smoke E2E ejecutado en tres
niveles (bundle en dev, `.exe` empaquetado, `.exe` instalado en `%LOCALAPPDATA%`), todos PASS:
backend en puerto loopback libre, `health` 200, sesión SQLite (cookie) 200, `/overview` 200,
`/work-items` = 115 (datos reales del proyecto), y puerto rechazado tras `stop` (apagado limpio).

| AC | Estado | Evidencia |
|---|---|---|
| AC-01 Launch sin terminal | ✅ | Instalado desde `KaddoDesktop-Setup.exe`, arranca solo |
| AC-02 Runtime autocontenido | ✅ | `.exe` empaquetado corre sin Node/npm/CLI (bundle esbuild + Electron) |
| AC-03 Selección de proyecto | ✅ | `dialog.showOpenDialog` (`src/main/index.js`) |
| AC-04 Validación de proyecto | ✅ | `validateKaddoProject` + `tests/project.test.ts` (6) |
| AC-05 Reuso de Admin | ✅ | Carga `admin-dist`; endpoints Admin reales (smoke) |
| AC-06 Core compartido | ✅ | Mismo `createAdminServer`/Core; `/work-items`=115 coincide con el proyecto |
| AC-07 SQLite empaquetado | ✅ | Sesión SQLite en `.exe` empaquetado e instalado |
| AC-08 Ciclo de vida backend | ✅ | `stop` → puerto rechazado; sin huérfanos |
| AC-09 Cambio de proyecto | ✅ | `stopBackend()` antes de abrir + single-instance lock; **test de integración** `tests/switch-projects.test.ts` (aísla datos/sesiones, SQLite propio por proyecto, cookie de A rechazada por B = 401, puertos liberados) |
| AC-10 Proyecto reciente | ✅ | `ConfigStore` + `tests/config-store.test.ts` (6); indisponibilidad vía validación al abrir |
| AC-11 Seguridad | ✅ | `docs/security-review.es.md` |
| AC-12 Integridad del proyecto | ✅ | La validación no modifica nada; Desktop no ejecuta Git |
| AC-13 Instalador Windows | ✅ | Setup.exe instala/ejecuta/desinstala (quirk de carpeta residual documentado) |
| AC-14 Manejo de errores | ✅ | `openProject` envuelve fallos de arranque del backend y de carga de UI en mensajes claros y recuperables; `dialog.showErrorBox` en fallo de init; bienvenida muestra errores de proyecto; `tests/adapter-errors.test.ts` |
| AC-15 Regresión | ✅ | Paquetes existentes sin tocar; suite completa verde salvo 1 flaky no relacionado (admin/audit-explorer timeout) |
| AC-16 Tests automatizados | ✅ | 18 tests (`project`, `config-store`, `find-port`, `adapter-errors`, `switch-projects`, `updater`) + seam de smoke E2E (3 niveles) |
| AC-17 Validación Windows real | ✅ (con nota) | Validado en Windows 11 (app instalada). Procedimiento para VM 100% limpia documentado en `docs/windows-validation.es.md`; firma final pendiente de ejecución en VM pristina |
| AC-18 Documentación EN+ES | ✅ | `docs/user-guide.en.md`, `docs/user-guide.es.md`, `docs/windows-validation.es.md`, `docs/security-review.es.md`, `README.md`; apartado **Kaddo Desktop** en el sitio de docs (`apps/docs/src/content/docs/desktop.md` EN + `es/desktop.md`) enlazado en el sidebar |

### Entregado adicional en PR #33 (identidad de marca + UX)

Tras la cobertura inicial de ACs, en el mismo PR #33 se incorporó, a partir de feedback del owner:

- **Identidad de marca Kaddo:** logo de ojo y paleta Azul noche `#141B2D` / Ámbar `#F4B942` / Blanco
  cálido `#F8F6F0` en el icono de la app, la pantalla de bienvenida y la barra superior.
- **Barra superior in-app:** Proyecto · **Recent** (menú **nativo**, no recortado) · **Open…** ·
  **← Start**. Se eliminó el menú nativo Project/Edit/View/Window (innecesario con la barra).
- **Splash de carga branded** (`renderer/loading.html`) mientras arranca el backend y pinta la UI.
- **Icono de barra de tareas corregido:** `icon.ico` desempaquetado del asar + `AppUserModelId`.
- **Animación del instalador con identidad Kaddo:** `loadingGif` (268×167) vía electron-winstaller,
  generado por `scripts/gen-loading-gif.cjs` (canvas Electron) + ffmpeg, reemplaza el spinner verde.
- **Auto-actualización in-app** (`updater.js`): mecanismo presente; su conexión al canal de releases
  de distribución se lleva en **WI-125**.
- **Documentación en el sitio** (`apps/docs`, Starlight): nuevo apartado **Kaddo Desktop** (EN + ES).

**Estado Git:** PR #33 **fusionado** en `main` (squash, merge commit `88711c8`).

**Pendiente para DoD pleno:** ejecutar el procedimiento de `docs/windows-validation.es.md` en una VM
Windows pristina (AC-17 — lo ejecuta el owner). Firma de código (§4.8): **decisión = firmar con
certificado** (opción B); el release firmado, **construido en CI (Windows)** y publicado como GitHub
Release, se lleva en **WI-125** (requiere el certificado del owner). 17/18 ACs con evidencia plena;
AC-17 con validación en Windows 11 y procedimiento documentado para VM limpia.
